// SPDX-License-Identifier: MIT
pragma solidity >=0.4.22 <0.9.0;

contract MyLog {
  event Log(address indexed sender, string message);
  string[] private _messages;
  constructor() {
    _messages.push("log head");
  }

  function log(string memory message) public {
    emit Log(msg.sender, message);
  }
  function arrayLog(string memory message) public {
    _messages.push(message);
  }
  function getArrayLog() public view returns (string[] memory) {
    return _messages;
  }
}
