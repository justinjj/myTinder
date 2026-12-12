const express = require("express");
const requestRouter = express.Router();

const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");

requestRouter.post(
  "/request/send/:status/:toUserId",
  userAuth,
  async (req, res) => {
    try {
      const fromUserId = req.user._id;
      const toUserId = req.params.toUserId;
      const status = req.params.status;

      const allowedStatus = ["ignored", "interested"];
      if (!allowedStatus.includes(status)) {
        return res
          .status(400)
          .json({ message: "Invalid status type: " + status });
      }

      const toUser = await User.findById(toUserId);
      if (!toUser) {
        return res.status(404).json({ message: "User not found!" });
      }

      const existingConnectionRequest = await ConnectionRequest.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });
      if (existingConnectionRequest) {
        return res
          .status(400)
          .send({ message: "Connection Request Already Exists!!" });
      }

      const connectionRequest = new ConnectionRequest({
        fromUserId,
        toUserId,
        status,
      });

      const data = await connectionRequest.save();

      const message = "ignored" === status
        ? req.user.firstName + " " + status + " at " + toUser.firstName
        : req.user.firstName + " is " + status + " in " + toUser.firstName;

      res.json({
        message,
        data,
      });
    } catch (err) {
      res.status(400).send("ERROR: " + err.message);
    }
  }
);

requestRouter.post("/request/review/:status/:requestId", userAuth, async (req, res)  => {
  try {
    const requestId = req.params.requestId;
    const status = req.params.status;
    const loggedInUserId = req.user._id;

    const allowedStatus = ["accepeted", "rejected"];
    if (!allowedStatus.includes(status)) {
      return res.status(400)
        .json({ message: "Invalid status type: " + status });
    }


    const connectionRequest = await ConnectionRequest.findOne({ 
      _id: requestId,
      toUserId: loggedInUserId,
      status: "interested"
    });
    if (!connectionRequest) {
      return res.status(404).json({ message: "Connection Request Not Found!"})
    }

    connectionRequest.status = status;
    const data = await connectionRequest.save(); 

    res.json({
      message: "Connection request " + status,
      data
    });

  }
  catch (err) {
    res.status(400).send("ERROR: " + err.message);
  }

});
module.exports = requestRouter;
