"use client";

import { useState } from "react";

export function Sendcard() {
    const [email, setEmail] = useState("");
    const [amount, setAmount] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSend() {
        if (!email || !amount) {
            alert("Fill all fields");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("/api/p2p/send", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    amount: Number(amount)
                })
            });

            const data = await res.json();

            if (res.ok) {
                alert("✅ Transfer successful");
                setEmail("");
                setAmount("");
            } else {
                alert(data.error);
            }

        } catch {
            alert("Network error");
        }

        setLoading(false);
    }

    return (
        <div className="bg-white/10 w-[30vw] h-[35vh] flex flex-col justify-center border rounded-4xl border-green-400 px-4 py-4 shadow-2xl gap-4">
            
            <input 
                type="text"
                placeholder="Receiver email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border   p-2 rounded"
            />

            <input 
                type="number"
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="border p-2 rounded"
            />

            <button 
                onClick={handleSend}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-900 text-white p-2 rounded disabled:opacity-50"
            >
                {loading ? "Sending..." : "Send Money"}
            </button>

        </div>
    );
}