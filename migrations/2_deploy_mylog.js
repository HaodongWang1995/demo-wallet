const MyLog = artifacts.require("MyLog");

module.exports = function (deployer) {
  deployer.deploy(MyLog);
};
