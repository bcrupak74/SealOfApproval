import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "nominate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "target", type: "address" }, { name: "name", type: "string" }, { name: "reason", type: "string" }, { name: "category", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "approve", type: "bool" }], outputs: [] },
  { name: "getNomination", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "nominator", type: "address" }, { name: "target", type: "address" }, { name: "name", type: "string" }, { name: "reason", type: "string" }, { name: "category", type: "string" }, { name: "approvals", type: "uint256" }, { name: "rejections", type: "uint256" }, { name: "result", type: "uint8" }, { name: "deadline", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyNominations", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "nominator", type: "address" }, { name: "target", type: "address" }, { name: "name", type: "string" }, { name: "reason", type: "string" }, { name: "category", type: "string" }, { name: "approvals", type: "uint256" }, { name: "rejections", type: "uint256" }, { name: "result", type: "uint8" }, { name: "deadline", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "hasVoted", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalNominations", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "threshold", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#818cf8";
const RESULT_LABEL = ["⏳ Pending", "✅ Approved", "❌ Rejected"];
const RESULT_COLORS = ["#fbbf24", "#4ade80", "#ef4444"];
const CATS = ["🏆 Excellence", "🤝 Community", "💡 Innovation", "🌟 Leadership", "🔬 Research", "🎨 Creative", "⚡ Performance", "🌐 Other"];

function NomCard({ nom, idx, address, onVote }: { nom: any; idx: number; address?: string; onVote: (id: number, approve: boolean) => void }) {
  const { data: voted } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVoted", args: address ? [BigInt(idx), address as `0x${string}`] : undefined, query: { enabled: !!address } });
  const now = Math.floor(Date.now() / 1000);
  const expired = now > Number(nom.deadline);
  const total = Number(nom.approvals) + Number(nom.rejections);
  const appPct = total > 0 ? (Number(nom.approvals) / total) * 100 : 50;

  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${RESULT_COLORS[nom.result]}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: RESULT_COLORS[nom.result], fontWeight: 700 }}>{RESULT_LABEL[nom.result]}</span>
          <span style={{ fontSize: 11, color: "#64748b" }}>{nom.category}</span>
        </div>
        <span style={{ fontSize: 10, color: "#475569" }}>#{idx} • {expired ? "Expired" : formatDistanceToNow(Number(nom.deadline))} left</span>
      </div>
      <div style={{ color: ACCENT, fontWeight: 700, fontSize: 16, marginBottom: 2 }}>{nom.name}</div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>{nom.reason}</div>
      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>
        {shortAddr(nom.target)} • by {shortAddr(nom.nominator)} • {formatDistanceToNow(Number(nom.createdAt))}
      </div>
      {/* Vote bar */}
      <div style={{ background: "#334155", borderRadius: 4, height: 6, marginBottom: 6, overflow: "hidden" }}>
        <div style={{ width: `${appPct}%`, height: "100%", background: "#4ade80", borderRadius: 4 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: "#4ade80" }}>👍 {nom.approvals.toString()} approvals</span>
        <span style={{ fontSize: 11, color: "#ef4444" }}>👎 {nom.rejections.toString()} rejections</span>
      </div>
      {nom.result === 0 && !expired && address && !voted && (
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onVote(idx, true)} style={{ flex: 1, padding: "7px 14px", background: "#4ade8022", color: "#4ade80", border: "1px solid #4ade8044", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>👍 Approve</button>
          <button onClick={() => onVote(idx, false)} style={{ flex: 1, padding: "7px 14px", background: "#ef444422", color: "#ef4444", border: "1px solid #ef444444", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>👎 Reject</button>
        </div>
      )}
      {voted && <span style={{ fontSize: 12, color: "#64748b" }}>✓ You voted</span>}
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"nominations" | "nominate">("nominations");
  const [target, setTarget] = useState("");
  const [nomName, setNomName] = useState("");
  const [reason, setReason] = useState("");
  const [category, setCategory] = useState(CATS[0]);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalNominations" });
  const { data: threshold } = useReadContract({ address: ADDR, abi: ABI, functionName: "threshold" });
  const { data: recent, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });

  useEffect(() => { if (isSuccess) { refetch(); refetchRecent(); setTarget(""); setNomName(""); setReason(""); setTxHash(undefined); setTab("nominations"); } }, [isSuccess]);

  const noms = (recent as any[]) ?? [];
  const totalNum = Number(total ?? 0);

  const doVote = (id: number, approve: boolean) => {
    writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(id), approve] }, { onSuccess: h => setTxHash(h) });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔏 SealOfApproval</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalNum} nominations • {threshold?.toString() ?? "5"} votes to approve</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["nominations", "nominate"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "nominations" ? "🗳️ Nominations" : "+ Nominate"}
            </button>
          ))}
        </div>

        {tab === "nominations" && (
          noms.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No nominations yet. Be the first to nominate!</div> :
            noms.map((nom, i) => <NomCard key={i} nom={nom} idx={totalNum - 1 - i} address={address} onVote={doVote} />)
        )}

        {tab === "nominate" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={target} onChange={e => setTarget(e.target.value)} placeholder="Nominee address (0x...)..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <input value={nomName} onChange={e => setNomName(e.target.value)} placeholder="Nominee's name or handle..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Why do they deserve this? Be specific..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {CATS.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "4px 10px", background: category === c ? ACCENT : "#0f172a", color: category === c ? "#fff" : "#94a3b8", border: `1px solid ${category === c ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ background: "#0f172a", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: 12, color: "#64748b" }}>
                  💡 Nominations open for 7 days. {threshold?.toString() ?? "5"} approvals needed for the seal. Community voting determines the outcome.
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "nominate", args: [target as `0x${string}`, nomName, reason, category] }, { onSuccess: h => setTxHash(h) })} disabled={!target || !nomName || !reason || isPending} style={{ width: "100%", padding: 12, background: target && nomName && reason ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: target && nomName && reason ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Nominating..." : isSuccess ? "✅ Nominated!" : "🔏 Submit Nomination"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
