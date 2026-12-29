import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

describe("ProductLedger", function () {
  async function deployLedger() {
    const [admin, manufacturer, distributor, stranger] = await ethers.getSigners();
    const ledger = await ethers.deployContract("ProductLedger");
    await ledger.registerManufacturer(manufacturer.address, "Northline Audio", "India");
    return { ledger, admin, manufacturer, distributor, stranger };
  }

  it("registers a product and verifies it as active", async function () {
    const { ledger, manufacturer } = await networkHelpers.loadFixture(deployLedger);
    const metadataHash = ethers.id("aurora-earbuds");

    await expect(ledger.connect(manufacturer).registerProduct("TM-NL-1001", metadataHash))
      .to.emit(ledger, "ProductRegistered");

    const product = await ledger.getProduct("TM-NL-1001");
    expect(product.exists).to.equal(true);
    expect(product.serial).to.equal("TM-NL-1001");
    expect(product.manufacturer).to.equal(manufacturer.address);
    expect(product.metadataHash).to.equal(metadataHash);
    expect(product.status).to.equal(1n);
  });

  it("rejects unknown manufacturers and duplicate serials", async function () {
    const { ledger, manufacturer, stranger } = await networkHelpers.loadFixture(deployLedger);
    const metadataHash = ethers.id("aurora-earbuds");

    await expect(
      ledger.connect(stranger).registerProduct("TM-NL-1001", metadataHash),
    ).to.be.revertedWithCustomError(ledger, "NotManufacturer");

    await ledger.connect(manufacturer).registerProduct("TM-NL-1001", metadataHash);
    await expect(
      ledger.connect(manufacturer).registerProduct("TM-NL-1001", metadataHash),
    ).to.be.revertedWithCustomError(ledger, "ProductExists");
  });

  it("records custody transfers and checkpoints", async function () {
    const { ledger, manufacturer, distributor } = await networkHelpers.loadFixture(deployLedger);
    await ledger.connect(manufacturer).registerProduct("TM-NL-1001", ethers.id("meta"));

    await ledger
      .connect(manufacturer)
      .transferCustody("TM-NL-1001", distributor.address, "Mumbai Port", ethers.id("ship"));
    await ledger
      .connect(distributor)
      .recordCheckpoint("TM-NL-1001", "Pune Warehouse", ethers.id("scan"));

    const product = await ledger.getProduct("TM-NL-1001");
    expect(product.currentHolder).to.equal(distributor.address);

    const history = await ledger.getHistory("TM-NL-1001");
    expect(history.length).to.equal(3);
    expect(history[1].location).to.equal("Mumbai Port");
    expect(history[2].kind).to.equal(2n);
  });

  it("marks recalled products so verification can fail closed", async function () {
    const { ledger, manufacturer } = await networkHelpers.loadFixture(deployLedger);
    await ledger.connect(manufacturer).registerProduct("TM-VX-2045", ethers.id("serum"));
    await ledger.connect(manufacturer).recallProduct("TM-VX-2045");

    const product = await ledger.getProduct("TM-VX-2045");
    expect(product.status).to.equal(2n);

    await expect(
      ledger.connect(manufacturer).recordCheckpoint("TM-VX-2045", "Lab", ethers.id("x")),
    ).to.be.revertedWithCustomError(ledger, "ProductNotActive");
  });

  it("returns empty product data for serials that were never registered", async function () {
    const { ledger } = await networkHelpers.loadFixture(deployLedger);
    const product = await ledger.getProduct("FAKE-0000");
    expect(product.exists).to.equal(false);
  });
});
