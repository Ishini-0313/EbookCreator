const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
    UnderlineType,
    ImageRun
} = require("docx");

const PDFdocument = require("pdfkit");
const markDownIt = require("markdown-it");
const Book = require("../models/Book");
const path = require("path");
const fs = require("fs");

const md = new markDownIt();

//typography configuration matching the pdf export
const DOCX_STYLE = {
    fonts: {
        body:"Charter",
        heading: "Inter"
    },
    sizes: {
        title:32,
        subtitle: 20,
        author: 18,
        chapterTitle: 24,
        h1:20,
        h2:18,
        h3:16,
        body:12
    },
    spacing:{
        paragraphBefore: 200,
        paragraphAfter: 200,
        chapterBefore: 400,
        chapterAfter: 300,
        headingBefore:300,
        headingAfter: 150
    },
};

//process markdown content into docx paragraph
const processMarkdownToDocx = (markdown) => {
    const tokens = md.parse(markdown,{});
    const paragraphs = [];
    let inList = false;
    let listType = null;
    let orderedCounter = 1;

    for(let i=0 ; i< tokens.length; i++){
        const token = tokens[i];

        try{
            if(token.type === "heading_open"){
                const level = parseInt(token.tag.substring(1), 10);
                const nextToken = tokens[i+1];

                if(nextToken && nextToken.type === "inline"){
                    let headingLevel;
                    let fontSize;

                    switch(level){
                        case 1:
                            headingLevel = HeadingLevel.HEADING_1;
                            fontSize = DOCX_STYLE.sizes.h1;
                            break;
                        case 2:
                            headingLevel = HeadingLevel.HEADING_2;
                            fontSize = DOCX_STYLE.sizes.h2;
                            break;
                        case 3:
                            headingLevel = HeadingLevel.HEADING_3;
                            fontSize = DOCX_STYLE.sizes.h3;
                            break;
                        default:
                            headingLevel = HeadingLevel.HEADING_3;
                            fontSize = DOCX_STYLE.sizes.h3;
                    }

                    paragraphs.push(
                        new Paragraph({
                            text: nextToken.content,
                            heading: headingLevel,
                            spacing:{
                                before: DOCX_STYLE.spacing.headingBefore,
                                after: DOCX_STYLE.spacing.headingAfter
                            },
                            style:{
                                font:DOCX_STYLE.fonts.heading,
                                size: fontSize * 2
                            }
                        })
                    );

                    i += 2; //skip inline and heading_close
                }
            }
            else if(token.type === "paragraph_open"){
                const nextToken = tokens[i+1];

                if(nextToken && nextToken.type === "inline" && nextToken.children){
                    const textRuns = processInlineContent(nextToken.children);

                    if(textRuns.length > 0){
                        paragraphs.push(
                            new Paragraph({
                                children: textRuns,
                                spacing: {
                                    before: inList? 100: DOCX_STYLE.spacing.paragraphBefore,
                                    after: inList? 100: DOCX_STYLE.spacing.paragraphAfter,
                                    line: 360
                                },
                                alignment: AlignmentType.JUSTIFIED
                            })
                        )
                    }

                    i += 2;
                }
            }
            else if(token.type === "bullet_list_open"){
                inList = true;
                listType = "bullet";
            }
            else if(token.type === "bullet_list_close"){
                inList = false;
                listType = null;

                paragraphs.push(new Paragraph({
                    text: "",
                    spacing: {after: 100}
                }));
            }
            else if(token.type === "ordered_list_open"){
                inList = true;
                listType = "ordered";
                orderedCounter = 1;
            }
            else if(token.type === "ordered_list_close"){
                inList = false;
                listType = null;
                orderedCounter = 1;
                paragraphs.push(
                    new Paragraph({
                        text: "",
                        spacing: {
                            after:100
                        }
                    })
                );
            }
            else if(token.type === "list_item_open"){
                const nextToken = tokens[i+1];
                
                if(nextToken && nextToken.type === "paragraph_open"){
                    const inlineToken = tokens[i+2];

                    if(inlineToken && inlineToken.type === "inline" && inlineToken.children){
                        const textRuns = processInlineContent(inlineToken.children);
                        let bulletText = "";
                        if(listType === "bullet"){
                            bulletText = ". ";
                        }
                        else if(listType === "ordered"){
                            bulletText = `${orderedCounter}. `;
                            orderedCounter++;
                        }
                        paragraphs.push(
                            new Paragraph({
                                children:[
                                    new TextRun({
                                        text:bulletText,
                                        font:DOCX_STYLE.fonts.body
                                    }),
                                    ...textRuns
                                ],
                                spacing:{before:50, after:50},
                                indent:{left:720}
                            })
                        );
                        i+=4;
                    }
                }
            }
            else if(token.type === "blockquote_open"){
                const nextToken = tokens[i+1];
                if(nextToken && nextToken.type === "paragraph_open"){
                    const inlineToken = tokens[i+2];
                    if(inlineToken && inlineToken.type === "inline"){
                        paragraphs.push(
                            new Paragraph({
                                children: [
                                    new TextRun({
                                        text: inlineToken.content,
                                        italics:true,
                                        color:"666666",
                                        font: DOCX_STYLE.fonts.body
                                    })
                                ],
                                spacing:{before: 200, after:200},
                                indent:{left: 720},
                                alignment: AlignmentType.JUSTIFIED,
                                border:{
                                    left:{
                                        color:"4F46E5",
                                        space:1,
                                        style:"single",
                                        size:24
                                    }
                                }
                            })
                        );
                        i+=4;
                    }
                }
            }
            else if(token.type === "code_block" || token.type === "fence"){
                paragraphs.push(
                    new Paragraph({
                        children:[
                            new TextRun({
                                text: token.content,
                                font: "Courier New",
                                size: 20,
                                color: "333333"
                            })
                        ],
                        spacing: {before:200, after:200},
                        shading:{
                            fill: "F5F5F5",
                        }
                    })
                )
            }
            else if(token.type === "hr"){
                paragraphs.push(
                    new Paragraph({
                        text: "",
                        border:{
                            bottom: {
                                color: "CCCCCC",
                                space: 1,
                                style: "single",
                                size: 6
                            },
                        },
                        spacing:{before:200, after:200}
                    })
                )
            }
        }catch(tokenError){
            console.error("Error processing token: ",token.type, tokenError);
            continue;
        }
    }
    return paragraphs;
};

//process inline content (bold, italic, text)

const processInlineContent = (children)=>{
    const textRuns = [];
    let currentFormatting = {bold:false, italic:false};
    let textBuffer = "";

    const flushText = ()=>{
        if(textBuffer.trim()){
            textRuns.push(
                new TextRun({
                    text:textBuffer,
                    bold:currentFormatting.bold,
                    italics: currentFormatting.italic,
                    font:DOCX_STYLE.fonts.body,
                    size:DOCX_STYLE.sizes.body * 2
                })
            );
            textBuffer = "";
        }
    };

    children.forEach((child)=>{
        if(child.type === "strong_open"){
            flushText();
            currentFormatting.bold = true;
        }else if(child.type === "strong_close"){
            flushText();
            currentFormatting.bold = false;
        }else if(child.type === "em_open"){
            flushText();
            currentFormatting.italic = true;
        }else if(child.type === "em_close"){
            flushText();
            currentFormatting.italic = false;
        }else if(child.type === "text"){
            textBuffer += child.content;
        }
    });

    flushText();
    return textRuns;
};

const exportAsDocument = async (req,res)=>{
    try{
        const book = await Book.findById(req.params.id);

        if(!book){
            return res.status(404).json({message: "Book not found"});
        }

        if(book.userId.toString() !== req.user._id.toString()){
            return res.status(401).json({message: "Not authorized"});
        }

        const sections = [];

        //cover page with image if available
        const coverPage = [];

        if(book.coverImage && !book.coverImage.includes("pravatar")){
            const imagePath = book.coverImage.substring(1);

            try{
                if(fs.existsSync(imagePath)){
                    const imageBuffer = fs.readFileSync(imagePath);

                    //add some top spacing
                    coverPage.push(
                        new Paragraph({
                            text: "",
                            spacing: {before: 1000},
                        })
                    );

                    //add image centered on page
                    coverPage.push(
                        new Paragraph({
                            children: [
                                new ImageRun({
                                    data: imageBuffer,
                                    transformation: {
                                        width: 400,
                                        height: 550
                                    }
                                })
                            ],
                            alignment: AlignmentType.CENTER,
                            spacing: {before: 200, after: 400}
                        })
                    );

                    //page break after cover
                    coverPage.push(
                        new Paragraph({
                            text: "",
                            pageBreakBefore: true
                        })
                    );
                }
            }catch(imgErr){
                console.error(`couldn't embed image :${imagePath}`, imgErr)
            }
        }

        sections.push(...coverPage);

        //title page section
        const titlePage = [];
        
        titlePage.push(
            new Paragraph({
                children:[
                    new TextRun({
                        text: book.title,
                        bold: true,
                        font: DOCX_STYLE.fonts.heading,
                        size: DOCX_STYLE.sizes.title * 2,
                        color: "1A202C"
                    })
                ],
                alignment: AlignmentType.CENTER,
                spacing: {before: 2000, after:400}
            })
        );

        //subtitle if exists
        if(book.subtitle && book.subtitle.trim()){
            titlePage.push(
                new Paragraph({
                    children:[
                        new TextRun({
                            text: book.subtitle,
                            font: DOCX_STYLE.fonts.heading,
                            size: DOCX_STYLE.sizes.subtitle *2,
                            color: "4A5568"
                        })
                    ],
                    alignment: AlignmentType.CENTER,
                    spacing: {after:400}
                })
            );
        }

        //author
        titlePage.push(
            new Paragraph({
                children: [
                    new TextRun({
                        text: `by ${book.author}`,
                        font: DOCX_STYLE.fonts.heading,
                        size: DOCX_STYLE.sizes.author *2,
                        color: "2D3748"
                    })
                ],
                alignment: AlignmentType.CENTER,
                spacing: {after:200}
            })
        );

        //decorative line
        titlePage.push(
            new Paragraph({
                text: "",
                border:{
                    bottom: {
                        color: "4F46E5",
                        space: 1,
                        style: "single",
                        size: 12
                    }
                },
                alignment: AlignmentType.CENTER,
                spacing: {before:400}
            })
        );

        sections.push(...titlePage);

        //process chapters
        book.chapters.forEach((chapter, index)=>{
            try{
                //page break before each chapter (except first)
                if(index > 0){
                    sections.push(
                        new Paragraph({
                            text: "",
                            pageBreakBefore: true
                        })
                    );
                }

                //chapter title
                sections.push(
                    new Paragraph({
                        children:[
                            new TextRun({
                                text: chapter.title,
                                bold: true,
                                font: DOCX_STYLE.fonts.heading,
                                size: DOCX_STYLE.sizes.chapterTitle *2,
                                color: "1A202C"
                            })
                        ],
                        spacing:{
                            before: {
                                before: DOCX_STYLE.spacing.chapterBefore,
                                after: DOCX_STYLE.spacing.chapterAfter
                            }
                        }
                    })
                );

                //chapter content
                const contentParagraphs = processMarkdownToDocx(chapter.content || "");
                sections.push(...contentParagraphs);
            }catch(chapterError){
                console.error(`Error processing chapter ${index}:`,chapterError);
            }
        });
            
        //create the document
        const doc = new Document({
            sections: [
                {
                    properties:{
                        page:{
                            margin:{
                                top:1440,
                                right:1440,
                                bottom:1440,
                                left:1440
                            }
                        }
                    },
                    children: sections,
                }
            ]
        });

        //generate the document buffer
        const buffer = await Packer.toBuffer(doc);

        //send the document
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        );
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${book.title.replace(/[^a-zA-Z0-9]/g, "_")}.docx"`
        );
        res.setHeader("Content-Length", buffer.length);
        res.send(buffer);
    }catch(error){
        console.error("Error exporting documet: ", error);

        if(!res.headersSent){
            res.status(500).json({
                message: "Server error during documet export",
                error: error.message
            });
        }
    }
};
// const exportAsPDF = async (req,res)=>{
//     try{
//         const book = await Book.findById(req.params.id);
//         if(!book){
//             return res.status(404).json({message: "Book not found"});
//         }
//         if(book.userId.toString() !== req.user._id.toString()){
//             return res.status(401).json({message: "Not authorized"});
//         }

//         //create pdf with safe setting
//         const doc = new PDFdocument({
//             margins: {top:72,bottom:72,left:72,right:72},
//             bufferPages:true,
//             autoFirstPage:true
//         });

//         //set headers before piping
//         res.setHeader("Content-Type","application/pdf");
//         res.setHeader(
//             "Content-Disposition",
//             `attachment; filename="${book.title.replace(/[^a-zA-Z0-9]/g, "_")}.pdf"`
//         );

//         doc.pipe(res);

//         //cover page with image if available
//         if(book.coverImage && !book.coverImage.includes("pravatar")){
//             const imagePath = book.coverImage.substring(1);

//             try{
//                 if(fs.existsSync(imagePath)){
//                     const pageWidth = doc.page.width-doc.page.margins.left-doc.page.margins.right;
//                     const pageHeight = doc.page.height-doc.page.margins.top-doc.page.margins.bottom;

//                     doc.image(imagePath, doc.page.margins.left, doc.page.margins.top,{
//                         fit:[pageWidth * 0.8, pageHeight * 0.8],
//                         align:"center",
//                         valign:"center"
//                     });
//                     doc.addPage();
//                 }
//             }catch(imgErr){
//                 console.error(`couldn't embed image :${imagePath}`, imgErr)
//             }
//         }

//         //Title page
//         doc
//             .font(TYPOGRAPHY.fonts.sansBold)
//             .fontSize(TYPOGRAPHY.sizes.title)
//             .fillColor(TYPOGRAPHY.colors.heading)
//             .text(book.title, {align: "center"});

//         doc.moveDown(2);

//         if(book.subtitle && book.subtitle.trim()){
//             doc
//             .font(TYPOGRAPHY.fonts.sans)
//             .fontSize(TYPOGRAPHY.sizes.h2)
//             .fillColor(TYPOGRAPHY.colors.text)
//             .text(book.subtitle, {align: "center"});
//             doc.moveDown(1);
//         }

//         doc
//             .font(TYPOGRAPHY.fonts.sans)
//             .fontSize(TYPOGRAPHY.sizes.author)
//             .fillColor(TYPOGRAPHY.colors.text)
//             .text(`by ${book.author}`, {align: "center"});

//         //procress chapters



        
//     }catch{

//     }
// };

module.exports = {exportAsDocument};