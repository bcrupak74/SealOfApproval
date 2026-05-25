// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SealOfApproval {
    enum Result { Pending, Approved, Rejected }
    struct Nomination {
        address nominator;
        address target;
        string name;
        string reason;
        string category;
        uint256 approvals;
        uint256 rejections;
        Result result;
        uint256 deadline;
        uint256 createdAt;
    }

    Nomination[] public nominations;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(address => uint256[]) private myNominations;
    uint256 public threshold;

    constructor() { threshold = 5; }

    function nominate(address target, string calldata name, string calldata reason, string calldata category) external returns (uint256) {
        require(target != msg.sender, "Can't nominate yourself");
        uint256 id = nominations.length;
        nominations.push(Nomination(msg.sender, target, name, reason, category, 0, 0, Result.Pending, block.timestamp + 7 days, block.timestamp));
        myNominations[msg.sender].push(id);
        return id;
    }

    function vote(uint256 id, bool approve) external {
        Nomination storage n = nominations[id];
        require(n.result == Result.Pending, "Already resolved");
        require(block.timestamp < n.deadline, "Expired");
        require(!hasVoted[id][msg.sender], "Already voted");
        hasVoted[id][msg.sender] = true;
        if (approve) {
            n.approvals++;
            if (n.approvals >= threshold) n.result = Result.Approved;
        } else {
            n.rejections++;
            if (n.rejections >= threshold) n.result = Result.Rejected;
        }
    }

    function getNomination(uint256 id) external view returns (Nomination memory) { return nominations[id]; }
    function getMyNominations() external view returns (uint256[] memory) { return myNominations[msg.sender]; }

    function getRecent(uint256 count) external view returns (Nomination[] memory) {
        uint256 total = nominations.length;
        uint256 n = count > total ? total : count;
        Nomination[] memory result = new Nomination[](n);
        for (uint256 i = 0; i < n; i++) result[i] = nominations[total - 1 - i];
        return result;
    }

    function totalNominations() external view returns (uint256) { return nominations.length; }
}
