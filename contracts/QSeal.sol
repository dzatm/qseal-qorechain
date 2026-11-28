// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title QSeal — quantum-sealed document certificates
/// @notice Seals a document hash on QoreChain with a hybrid post-quantum
///         signed transaction, so anyone can later prove the document
///         existed in exactly this form before Q-Day. The contract only
///         stores the hash, never the document itself.
contract QSeal {
    struct Seal {
        address sealer;
        uint64 sealedAt;
        uint64 blockNumber;
        string label;
    }

    /// @notice All seals, keyed by the document hash.
    mapping(bytes32 => Seal) private _seals;

    /// @notice How many documents have been sealed in total.
    uint256 public sealCount;

    /// @notice Emitted when a document hash is sealed.
    event Sealed(
        bytes32 indexed docHash,
        address indexed sealer,
        string label,
        uint64 sealedAt
    );

    /// @notice Seal a document hash. One hash can only be sealed once:
    ///         the first seal is the proof of existence.
    /// @param docHash SHA-256 (or any 32-byte) hash of the document.
    /// @param label A short human-readable name for the document.
    function seal(bytes32 docHash, string calldata label) external {
        require(docHash != bytes32(0), "QSeal: empty hash");
        require(_seals[docHash].sealedAt == 0, "QSeal: already sealed");

        uint64 nowTs = uint64(block.timestamp);
        _seals[docHash] = Seal({
            sealer: msg.sender,
            sealedAt: nowTs,
            blockNumber: uint64(block.number),
            label: label
        });
        sealCount += 1;

        emit Sealed(docHash, msg.sender, label, nowTs);
    }

    /// @notice Read a seal back. Returns zero values if the hash was
    ///         never sealed.
    function getSeal(bytes32 docHash)
        external
        view
        returns (
            address sealer,
            uint64 sealedAt,
            uint64 blockNumber,
            string memory label
        )
    {
        Seal storage s = _seals[docHash];
        return (s.sealer, s.sealedAt, s.blockNumber, s.label);
    }

    /// @notice True if this hash has been sealed.
    function isSealed(bytes32 docHash) external view returns (bool) {
        return _seals[docHash].sealedAt != 0;
    }
}
