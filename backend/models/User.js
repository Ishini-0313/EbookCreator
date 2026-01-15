const mongoose = require("mongoose");

const bcrypt = require("bcryptjs");

const userShcema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true
        },
        email:{
            type: String,
            required: true,
            unique: true,
            lowercase: true
        },
        password:{
            type: String,
            required: true,
            minlength: 6,
            select: false
        },
        avatar:{
            type: String,
            default: "",
        },
        isPro:{
            type: Boolean,
            default: false
        },
    },
    {
        timestamps: true
    }
);

//password hashing middleware
userShcema.pre("save",async function (next){
    if(!this.isModified("password")) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    // next();
});

//method to compare password
userShcema.methods.matchPassword = async function (enteredPassword){
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userShcema);