import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../.././lib/auth";
import { prisma } from "../../../../../../../packages/db/lib/prisma";

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || !session.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const senderEmail = session.user.email;

        const { email: receiverEmail, amount } = await req.json();

        if (!receiverEmail || !amount || amount <= 0) {
            return NextResponse.json({ error: "Invalid input" }, { status: 400 });
        }

        if (senderEmail === receiverEmail) {
            return NextResponse.json({ error: "Cannot send to yourself" }, { status: 400 });
        }

        // 🔍 find users
        const sender = await prisma.user.findUnique({
            where: { email: senderEmail },
            include: { balance: true }
        });

        const receiver = await prisma.user.findUnique({
            where: { email: receiverEmail },
            include: { balance: true }
        });

        if (!sender || !receiver) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        if (!sender.balance || sender.balance.amount < amount) {
            return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
        }

        // ⚡ TRANSACTION (CRITICAL)
        await prisma.$transaction(async (tx) => {

    // 🔒 lock sender balance row
    const senderBalance = await tx.balance.findUnique({
        where: { userId: sender.id }
    });

    if (!senderBalance || senderBalance.amount < amount) {
        throw new Error("Insufficient balance");
    }

    // deduct
    await tx.balance.update({
        where: { userId: sender.id },
        data: {
            amount: {
                decrement: amount
            }
        }
    });

    // add
    await tx.balance.update({
        where: { userId: receiver.id },
        data: {
            amount: {
                increment: amount
            }
        }
    });

    // record
    await tx.p2PTransfer.create({
        data: {
            fromUserId: sender.id,
            toUserId: receiver.id,
            amount
        }
    });
});

        return NextResponse.json({ message: "Transfer successful" });

    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}