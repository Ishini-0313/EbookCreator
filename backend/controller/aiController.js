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
        const {chapterTitle, chapterDescription, style} = req.body;

        if(!chapterTitle){
            return res.status(400).json({message: "Plaese provide  a chapter title"});
        }

        const prompt = `
            You are an expert writer specializing in ${style} content. Write a complete chapter for a book with the following specifications:

            Chapter title: "${chapterTitle}"
            ${chapterDescription? `Chapter description: ${chapterDescription}`: ""}
            Writing style: ${style}
            Target length: Comprehensive and detailed(aim for 1500-2500 words)

            Requirements:
            1. Write in a ${style.toLowerCase()} tone throughout the chapter
            2. Structure the content with clear sections and smooth transitions
            3. Include relevant examples, explanations, or enecdots as appropriate for the style
            4. Ensure the content flows logically from introduction to conclusion
            5. Make the content engaging and valuable to readers
            ${chapterDescription? '6. Cover all points mentioned in the chapter description': "" }

            Format guidelines:
            - start with a compelling opening paragraph
            - Use claer paragraph breaks for readability
            - Include subheadings if appropriate for the content length
            - End with a strong conclusion or transition to the next chapter
            - write in plain text without markdown formatting

            Begin writing the chapter content now:
        `;

        const response = await ai.models.generateContent({
            model:"gemini-2.5-flash-lite",
            contents:prompt
        });

        res.status(200).json({content: response.text});
    }catch(error){
        console.error("Error generating chapter:",error);
        res.status(500).json({message: "Server error during AI chapter generation"});
    }
};

module.exports = {
    generateOutline,
    generateChapterContent
}