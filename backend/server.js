require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path= require("path");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoute");
const bookRoutes = require("./routes/bookRoute");
const aiRoutes = require("./routes/aiRoute");
const exportRotes = require("./routes/exportRoute");

const app = express();

//middleware to handle cors

app.use(
    cors({
        origin: "*",
        methods: ["GET","POST","PUT","DELETE"],
        allowedHeaders: ["Content-Type","Authorization"]
    })
);

//connect db
connectDB();

//middleware
app.use(express.json());

//static folder for upload
app.use("./backend/uploads", express.static(path.join(__dirname, "uploads")));

//routes here
app.use("/api/auth", authRoutes);
app.use("/api/book", bookRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/export", exportRotes);



//start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=>
    console.log(`server running on port ${PORT}`)
);
