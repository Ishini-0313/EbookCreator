const jwt = require("jsonwebtoken");
const User = require("../models/User");

//helper: generate jwt
const generateToken = (id)=>{
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn: "7d"});
}

exports.registerUser = async (req, res) => {
    const {name, email, password} = req.body;
    try{
        if(!name || !email || !password){
            return res.status(400).json({message: "Please fill all the fields"});
        }

        //check if user exists
        const userExists = await User.findOne({email});
        if(userExists){
            return res.status(400).json({message: "user already exists"});
        }

        //create user
        const user = await User.create({name, email, password});

        if(user){
            res.status(201).json({message: "user created successfully", token: generateToken(user._id)});
        }else{
            res.status(400).json({message: "Invalid user data"});
        }
    }
    catch(error){
        res.status(500).json({message: "server error", error: error.message});
    }
};

exports.loginUser = async (req,res)=>{
    const {email, password} = req.body;
    try{
        const user = await User.findOne({email}).select("+password");

        if(user && (await user.matchPassword(password))){
            res.json({
                message: "Login success",
                _id: user._id,
                name: user.name,
                email: user.email,
                token: generateToken(user._id)
            });
        }else{
            res.status(401).json({message: "invalid credentials"});
        }
    }
    catch(error){
        res.status(500).json({message: "server error"});
    }
}

exports.getProfile = async (req, res) => {
    try{
        const user = await User.findById(req.user.id);

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            isPro: user.isPro
        });
    }
    catch(error){
        res.status(500).json({message: "server error"});
    }
}

exports.updateUserProfile = async (req, res) => {
    try{
        const user = await User.findById(req.user.id);

        if(user){
            user.name = req.body.name || user.name;
            const updatedUser = await user.save();
            res.json({
                _id: updatedUser._id,
                name: updatedUser.name
            });
        }else{
            res.status(404).json({message: "user not found"});
        }
    }
    catch(error){
        res.status(500).json({message: "server error", error: error.message});
    }
}