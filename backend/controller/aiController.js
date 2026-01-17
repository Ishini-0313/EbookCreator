const {GoogleGenAI} = require("@google/genai");

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});

//generate a book outline
const generateOutline = async(req,res)=>{
    try{
        const {topic, style, numChapters, description} = req.body;

        if(!topic){
            return res.status(400).json({message: "Please provide a topic"});
        }

        const prompt = `
            You are an expert outline generator. Create a comprehensive book outline based on the following requirements:
            Topic : "${topic}"
            ${description ? `Description: ${description}` : ""}
            Writing Style : "${style}"
            Number of chapters : ${numChapters || 5}

            Requirements:
            1. Generate exactly ${numChapters || 5} chapters
            2. Each chapter title should be clear, engaging, and follow a logical progression
            3. Each chapter description should be 2-3 sentences explaining what the chapter covers
            4. Ensure chapters build upon each other coherently
            5. Match the "${style}" writing style in your titles and descriptions

            Output Format:
            Return Only a valid json array with no additional text, markdown or formatting. Each object must have exactly two keys: "title" and "description".

            Example Structure:
            [
                {
                    "title": "Chapter 1: Introduction to the topic",
                    "description": "A comprehensive overview introducing the main concepts. Sets the foundation for understanding the subject matter"
                },
                {
                    "title": "Chapter 2: Core Principals",
                    "description": "Explores the fundamental principals and theories. Provides detailed examples and real-world applications."
                }
            ]
            Generate the outline now:
        `;

        const response = await ai.models.generateContent({
            model:"gemini-2.5-flash-lite",
            contents: prompt
        });

        const text = response.text;

        //find and extract the json array from the response text
        const startIndex = text.indexOf("[");
        const endIndex = text.lastIndexOf("]");

        if(startIndex === -1 || endIndex === -1){
            console.error("Could not find json array in ai responce:", text);
            return res.status(500).json({message: "failed to parse ai response, No json array found"});
        }

        const jsonString = text.substring(startIndex, endIndex+1);

        //validate if the response is valid json
        try{
            const outline = JSON.parse(jsonString);
            res.status(200).json({outline});
        }catch(e){
            console.error("failed to parse ai response:", jsonString);
            res.status(500).json({message: "failed to generate a valid outline. The ai response was not a valid json"});
        }
    }catch(error){
        console.error("Error generating outline:", error);
        res.status(500).json({message: "Server error during AI outline generation"});
    }
};

//generate contenct for a chapter
const generateChapterContent = async (req,res)=>{
    try{

    }catch(error){
        console.error("Error generating chapter:",error);
        res.status(500).json({message: "Server error during AI chapter generation"});
    }
};

module.exports = {
    generateOutline,
    generateChapterContent
}