const express = require("express");
const userRouter = express.Router();

const { userAuth } = require("../middlewares/auth");
const connectionRequest = require("../models/connectionRequest");
const User = require("../models/user");

userRouter.get("/user/requests/received", userAuth, async (req, res) => {
    try {
        const user = req.user;
        const connections = await connectionRequest.find({
            toUserId: user._id,
            status: "interested"
        }).populate("fromUserId", "firstName lastName");

        res.json({
            message: "Connections fetched successfully",
            data: connections
        })

    } catch (err) {
        res.status(400).send("ERROR : " + err.message);
    }
})

userRouter.get("/user/connections", userAuth, async (req, res) => {
    try {
        const userId = req.user._id;
        const requests = await connectionRequest.find({
            $or: [
                { fromUserId: userId, status: "accepeted"},
                { toUserId: userId, status: "accepeted"}
            ]
        }).populate("fromUserId toUserId", "firstName lastName");

        const data = requests.map((request) => {
            if (request.fromUserId._id.toString() === userId.toString()){
                return request.toUserId;
            }
            return request.fromUserId;
        })

        res.json({
            message: "Request fetched successfully",
            data
        })
    } catch (err) {
        res.status(400).send("ERROR : ", err.message);
    }
})

userRouter.get("/user/feed", userAuth, async (req, res) => {
    try {
        const userId = req.user._id;

        const page = parseInt(req.query.page) || 1;
        let limit = parseInt(req.query.limit) || 10;
        limit = limit > 50 ? 50 : limit;
        const skip = (page - 1) * limit;

        const requests = await connectionRequest.find({
            $or: [
                { fromUserId: userId },
                { toUserId: userId }
            ]
        });

        const hideUserList = new Set();

        requests.forEach((request) => {
            hideUserList.add(request.fromUserId.toString());
            hideUserList.add(request.toUserId.toString());
        });

        const users = await User.find({
            $and: [
                { _id: { $nin: Array.from(hideUserList) } },
                { _id: { $ne: userId } }
            ]
        }).select("firstName lastName about skills").skip(skip).limit(limit);

        res.json({
            message: "Feed fetched successfully",
            data: users
        });

    } catch (err) {
        res.status(400).send("ERROR : ", err.message);
    }
})

module.exports = userRouter;