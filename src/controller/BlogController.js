const { tblBlog, tblUser, Sequelize } = require("../models");
const { Exc, throwError, isValidEmail } = require("../validation/validation");
const fs = require("fs");
const path = require("path");

// const createBlog = Exc(async (req, res) => {
//   const { Title, Content, AuthorEmail, AuthorName } = req.body;
//   const files = req.files || [];

//   let arr = ["Title", "Content", "AuthorEmail", "AuthorName"];

//   for (const field of arr) {
//     if (!req.body[field]) {
//       throwError(`${field} is mandatory`, 400);
//     }
//   }
//   if (!isValidEmail(AuthorEmail)) throwError("Please enter a valid email", 400);
//   let fileName;
//   if (files.length > 0 ) {
//     const file = files[0];

//     const uploadPath = path.join(__dirname, "../../BlogImage");
//     if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath);
//     let extention = file.originalname.split(".").pop();
//     fileName = `LTS_Blog_${Date.now()}.${extention}`;
//     const filePath = path.join(uploadPath, fileName);
//     fs.writeFileSync(filePath, file.buffer);
//   }

//   await tblBlog.create({
//     Title,
//     Content,
//     ImagePath: file.length > 0 || !file ?`/../BlogImage/${fileName}`: "",
//     AuthorEmail,
//     AuthorName,
//   });

//   return {
//     custom: true,
//     status: 201,
//     message: "Blog submitted successfully.",
//   };
// });

const createBlog = Exc(async (req, res) => {
    const { Title, Content, AuthorEmail, AuthorName } = req.body;
    const files = req.files || [];
    
    const requiredFields = ["Title", "Content", "AuthorEmail", "AuthorName"];
    for (const field of requiredFields) {
      if (!req.body[field] || req.body[field].trim() === '') {
        throwError(`${field} is mandatory`, 400);
      }
    }
  
    if (!isValidEmail(AuthorEmail)) {
      throwError("Please enter a valid email", 400);
    }
  
    let imagePath = "";
    if (files.length > 0) {
      const file = files[0];
      
      const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
      const extension = file.originalname.split('.').pop().toLowerCase();
      if (!allowedExtensions.includes(extension)) {
        throwError("Invalid file type. Only jpg, jpeg, png, and gif are allowed", 400);
      }
  
      const maxSize = 5 * 1024 * 1024; 
      if (file.size > maxSize) {
        throwError("File size exceeds 5MB limit", 400);
      }
  
      try {
        const uploadPath = path.join(__dirname, "../../BlogImage");
        
        await fs.promises.mkdir(uploadPath, { recursive: true });
        
        const fileName = `NDDB_Blog_${Date.now()}.${extension}`;
        const filePath = path.join(uploadPath, fileName);
        
        await fs.promises.writeFile(filePath, file.buffer);
        
        imagePath = `/../BlogImage/${fileName}`;
      } catch (error) {
        throwError("Error uploading file: " + error.message, 500);
      }
    }
  
    await tblBlog.create({
      Title: Title.trim(),
      Content: Content.trim(),
      ImagePath: imagePath,
      AuthorEmail: AuthorEmail.trim(),
      AuthorName: AuthorName.trim(),
    });
  
    return {
      custom: true,
      status: 201,
      message: "Blog submitted successfully.",
    };
});

const updateStatus = Exc(async (req, res) => {
  const { id } = req.params;
  const { user_id } = req.decodedToken.data;
  let { Status } = req.query;
  let blog = await tblBlog.findOne({ where: { id } });
  if (!blog) throwError("Blog not found", 404);
  if (Status == "Approved") {
    blog.Status = "Approved";
    blog.StatusBy = user_id
  } else if (Status = "Rejected") {
    blog.Status = "Rejected";
    blog.StatusBy = user_id
  }
  await blog.save();

  return {
    custom: true,
    status: 200,
    message: `Blog ${Status} successfully.`,
  };
});

const getAllBlogs = Exc(async (req, res) => {
  const blogs = await tblBlog.findAll({
    where: {
      Status: "Approved",
    },
    include:[
      {
        model :tblUser,
        attributes: [],
      }
    ],
    attributes: {
      exclude: ["updatedAt"],
      include: [[Sequelize.col("tblUser.user_name"), "ApprovedBy"]],
    },
    order: [["createdAt", "DESC"]], 
    raw: true,
    
  });
  const blogsWithImages = await Promise.all(blogs.map(async (blog) => {

    const fullImagePath = path.join(__dirname,"..", blog.ImagePath); 
    try {
      const imageBuffer = fs.readFileSync(fullImagePath);
      const imageBase64 = imageBuffer.toString('base64');
      
      return {
        ...blog,
        imageBase64, 
      };
    } catch (error) {
      console.error('Error reading image file:', error);
      return {
        ...blog,
        imageBase64: null, 
      };
    }
  }));
  return {
    custom: true,
    status: 200,
    message: "Blog retrieved successfully.",
    data: blogsWithImages,
  };
});

const getAllPostedBlogs = Exc(async()=>{
  const blogs = await tblBlog.findAll({
    include:[
      {
        model :tblUser,
        attributes: [],
      }
    ],
    attributes: {
      exclude: ["updatedAt"],
      include: [[Sequelize.col("tblUser.user_name"), "ApprovedBy"]],
    },
    order: [["createdAt", "DESC"]], 
    raw:true 
  })
  const blogsWithImages = await Promise.all(blogs.map(async (blog) => {

    const fullImagePath = path.join(__dirname,"..", blog.ImagePath); 
    try {
      const imageBuffer = fs.readFileSync(fullImagePath);
      const imageBase64 = imageBuffer.toString('base64');
      
      return {
        ...blog,
        imageBase64, 
      };
    } catch (error) {
      console.error('Error reading image file:', error);
      return {
        ...blog,
        imageBase64: null, 
      };
    }
  }));
  return {
    custom: true,
    status: 200,
    message: "Blog retrieved successfully.",
    data: blogsWithImages,
    };
})

module.exports = { createBlog, updateStatus, getAllBlogs,getAllPostedBlogs };