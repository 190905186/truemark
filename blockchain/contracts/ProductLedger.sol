// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title TrueMark Product Ledger
/// @notice On-chain registry for product authenticity, custody, and recalls.
contract ProductLedger {
    enum ProductStatus {
        Unknown,
        Active,
        Recalled,
        Destroyed
    }

    enum EventKind {
        Registered,
        CustodyTransferred,
        Checkpoint,
        Recalled,
        Destroyed
    }

    struct Manufacturer {
        address account;
        string name;
        string country;
        bool active;
        uint256 registeredAt;
    }

    struct Product {
        string serial;
        address manufacturer;
        bytes32 metadataHash;
        ProductStatus status;
        address currentHolder;
        uint256 registeredAt;
        uint256 eventCount;
        bool exists;
    }

    struct LedgerEvent {
        string serial;
        EventKind kind;
        address actor;
        address to;
        string location;
        bytes32 dataHash;
        uint256 timestamp;
        uint256 blockNumber;
    }

    address public immutable admin;

    mapping(address => Manufacturer) public manufacturers;
    address[] private manufacturerIndex;

    mapping(bytes32 => Product) private products;
    mapping(bytes32 => LedgerEvent[]) private history;
    bytes32[] private serialIndex;

    event ManufacturerRegistered(address indexed account, string name, string country);
    event ProductRegistered(
        bytes32 indexed serialHash,
        string serial,
        address indexed manufacturer,
        bytes32 metadataHash
    );
    event CustodyTransferred(
        bytes32 indexed serialHash,
        string serial,
        address indexed from,
        address indexed to,
        string location
    );
    event CheckpointRecorded(
        bytes32 indexed serialHash,
        string serial,
        address indexed actor,
        string location
    );
    event ProductRecalled(bytes32 indexed serialHash, string serial, address indexed actor);
    event ProductDestroyed(bytes32 indexed serialHash, string serial, address indexed actor);

    error NotAdmin();
    error NotManufacturer();
    error NotHolder();
    error ManufacturerExists();
    error ManufacturerUnknown();
    error ProductExists();
    error ProductUnknown();
    error ProductNotActive();
    error InvalidSerial();
    error InvalidAddress();

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    function serialHashOf(string memory serial) public pure returns (bytes32) {
        return keccak256(bytes(serial));
    }

    function registerManufacturer(
        address account,
        string calldata name,
        string calldata country
    ) external onlyAdmin {
        if (account == address(0)) revert InvalidAddress();
        if (manufacturers[account].active) revert ManufacturerExists();

        manufacturers[account] = Manufacturer({
            account: account,
            name: name,
            country: country,
            active: true,
            registeredAt: block.timestamp
        });
        manufacturerIndex.push(account);

        emit ManufacturerRegistered(account, name, country);
    }

    function registerProduct(
        string calldata serial,
        bytes32 metadataHash
    ) external returns (bytes32 serialHash) {
        if (!manufacturers[msg.sender].active) revert NotManufacturer();
        if (bytes(serial).length == 0 || bytes(serial).length > 64) revert InvalidSerial();

        serialHash = serialHashOf(serial);
        if (products[serialHash].exists) revert ProductExists();

        products[serialHash] = Product({
            serial: serial,
            manufacturer: msg.sender,
            metadataHash: metadataHash,
            status: ProductStatus.Active,
            currentHolder: msg.sender,
            registeredAt: block.timestamp,
            eventCount: 1,
            exists: true
        });
        serialIndex.push(serialHash);

        history[serialHash].push(
            LedgerEvent({
                serial: serial,
                kind: EventKind.Registered,
                actor: msg.sender,
                to: msg.sender,
                location: manufacturers[msg.sender].country,
                dataHash: metadataHash,
                timestamp: block.timestamp,
                blockNumber: block.number
            })
        );

        emit ProductRegistered(serialHash, serial, msg.sender, metadataHash);
    }

    function transferCustody(
        string calldata serial,
        address to,
        string calldata location,
        bytes32 dataHash
    ) external {
        bytes32 serialHash = serialHashOf(serial);
        Product storage product = _requireActive(serialHash);
        if (product.currentHolder != msg.sender) revert NotHolder();
        if (to == address(0)) revert InvalidAddress();

        address from = product.currentHolder;
        product.currentHolder = to;
        product.eventCount += 1;

        history[serialHash].push(
            LedgerEvent({
                serial: serial,
                kind: EventKind.CustodyTransferred,
                actor: msg.sender,
                to: to,
                location: location,
                dataHash: dataHash,
                timestamp: block.timestamp,
                blockNumber: block.number
            })
        );

        emit CustodyTransferred(serialHash, serial, from, to, location);
    }

    function recordCheckpoint(
        string calldata serial,
        string calldata location,
        bytes32 dataHash
    ) external {
        bytes32 serialHash = serialHashOf(serial);
        Product storage product = _requireActive(serialHash);
        if (product.currentHolder != msg.sender && product.manufacturer != msg.sender) {
            revert NotHolder();
        }

        product.eventCount += 1;
        history[serialHash].push(
            LedgerEvent({
                serial: serial,
                kind: EventKind.Checkpoint,
                actor: msg.sender,
                to: product.currentHolder,
                location: location,
                dataHash: dataHash,
                timestamp: block.timestamp,
                blockNumber: block.number
            })
        );

        emit CheckpointRecorded(serialHash, serial, msg.sender, location);
    }

    function recallProduct(string calldata serial) external {
        bytes32 serialHash = serialHashOf(serial);
        Product storage product = products[serialHash];
        if (!product.exists) revert ProductUnknown();
        if (product.manufacturer != msg.sender && msg.sender != admin) revert NotManufacturer();
        if (product.status != ProductStatus.Active) revert ProductNotActive();

        product.status = ProductStatus.Recalled;
        product.eventCount += 1;
        history[serialHash].push(
            LedgerEvent({
                serial: serial,
                kind: EventKind.Recalled,
                actor: msg.sender,
                to: product.currentHolder,
                location: "",
                dataHash: bytes32(0),
                timestamp: block.timestamp,
                blockNumber: block.number
            })
        );

        emit ProductRecalled(serialHash, serial, msg.sender);
    }

    function destroyProduct(string calldata serial) external {
        bytes32 serialHash = serialHashOf(serial);
        Product storage product = products[serialHash];
        if (!product.exists) revert ProductUnknown();
        if (product.currentHolder != msg.sender && product.manufacturer != msg.sender) {
            revert NotHolder();
        }
        if (product.status == ProductStatus.Destroyed) revert ProductNotActive();

        product.status = ProductStatus.Destroyed;
        product.eventCount += 1;
        history[serialHash].push(
            LedgerEvent({
                serial: serial,
                kind: EventKind.Destroyed,
                actor: msg.sender,
                to: product.currentHolder,
                location: "",
                dataHash: bytes32(0),
                timestamp: block.timestamp,
                blockNumber: block.number
            })
        );

        emit ProductDestroyed(serialHash, serial, msg.sender);
    }

    function getProduct(string calldata serial) external view returns (Product memory) {
        return products[serialHashOf(serial)];
    }

    function getHistory(string calldata serial) external view returns (LedgerEvent[] memory) {
        return history[serialHashOf(serial)];
    }

    function getManufacturer(address account) external view returns (Manufacturer memory) {
        return manufacturers[account];
    }

    function productCount() external view returns (uint256) {
        return serialIndex.length;
    }

    function manufacturerCount() external view returns (uint256) {
        return manufacturerIndex.length;
    }

    function serialHashAt(uint256 index) external view returns (bytes32) {
        return serialIndex[index];
    }

    function manufacturerAt(uint256 index) external view returns (address) {
        return manufacturerIndex[index];
    }

    function listSerials() external view returns (string[] memory serials) {
        serials = new string[](serialIndex.length);
        for (uint256 i = 0; i < serialIndex.length; i++) {
            serials[i] = products[serialIndex[i]].serial;
        }
    }

    function _requireActive(bytes32 serialHash) private view returns (Product storage product) {
        product = products[serialHash];
        if (!product.exists) revert ProductUnknown();
        if (product.status != ProductStatus.Active) revert ProductNotActive();
    }
}
