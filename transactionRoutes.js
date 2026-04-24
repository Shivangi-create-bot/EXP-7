import express from "express";
import mongoose from "mongoose";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";

const router = express.Router();

router.post("/transfer", async (req, res) => {
  const { from, to, amount } = req.body;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const sender = await Account.findOne({ name: from }).session(session);
    const receiver = await Account.findOne({ name: to }).session(session);

    if (!sender || !receiver) {
      throw new Error("Account not found");
    }

    if (sender.balance < amount) {
      throw new Error("Insufficient balance");
    }

    sender.balance -= amount;
    receiver.balance += amount;

    await sender.save({ session });
    await receiver.save({ session });

    await Transaction.create([{
      from, to, amount, status: "SUCCESS"
    }], { session });

    await session.commitTransaction();
    session.endSession();

    res.json({ msg: "Transaction Successful" });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    await Transaction.create({
      from, to, amount, status: "FAILED"
    });

    res.status(400).json({ msg: error.message });
  }
});

export default router;