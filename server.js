
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());

app.use(session({
    secret: "jobconnect-secret-key-change-before-deployment",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// DATABASE CONNECTION
mongoose.connect("mongodb://127.0.0.1:27017/jobconnect")
    .catch(error => console.log("MongoDB Error:", error));


// JOB MODEL
const jobSchema = new mongoose.Schema({
    title: String,
    company: String,
    location: String,
    salary: String,
    jobType: String
});

const Job = mongoose.model("Job", jobSchema, "jobs");


// USER MODEL
const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    }
});

const User = mongoose.model("User", userSchema, "users");


// APPLICATION MODEL
const applicationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    applicantName: String,
    applicantEmail: String,
    appliedJob: String,
    coverLetter: String,
    status: {
        type: String,
        enum: ["Pending", "Shortlisted", "Rejected"],
        default: "Pending"
    },
    appliedAt: {
        type: Date,
        default: Date.now
    }
});

const Application = mongoose.model(
    "Application",
    applicationSchema,
    "applications"
);


// LOGIN CHECK
function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please login first!"
        });
    }

    next();
}


// ADMIN CHECK
async function requireAdmin(req, res, next) {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first!"
            });
        }

        const user = await User.findById(req.session.userId);

        if (!user || user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied! Admin only."
            });
        }

        next();

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Admin verification failed!"
        });
    }
}


// REGISTER API
app.post("/api/register", async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "All fields are required!"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters!"
            });
        }

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered!"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            fullName,
            email,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Registration failed!"
        });
    }
});


// LOGIN API
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required!"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        req.session.userId = user._id.toString();

        res.json({
            message: "Login successful!",
            user: {
                fullName: user.fullName,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Login failed!"
        });
    }
});


// CHECK LOGGED-IN USER
app.get("/api/me", requireLogin, async (req, res) => {
    try {
        const user = await User.findById(req.session.userId)
            .select("-password");

        if (!user) {
            return res.status(401).json({
                message: "User not found!"
            });
        }

        res.json({
            fullName: user.fullName,
            email: user.email,
            role: user.role
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to check login!"
        });
    }
});


// LOGOUT API
app.post("/api/logout", (req, res) => {
    req.session.destroy(error => {
        if (error) {
            return res.status(500).json({
                message: "Logout failed!"
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logged out successfully!"
        });
    });
});


// GET ALL JOBS - PUBLIC
app.get("/api/jobs", async (req, res) => {
    try {
        const jobs = await Job.find();
        res.json(jobs);
    } catch (error) {
        res.status(500).json({
            message: "Error loading jobs"
        });
    }
});


// ADD JOB - ADMIN ONLY
app.post("/api/jobs", requireAdmin, async (req, res) => {
    try {
        const newJob = new Job(req.body);
        await newJob.save();

        res.status(201).json({
            message: "Job added successfully!",
            job: newJob
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error adding job"
        });
    }
});


// EDIT JOB - ADMIN ONLY
app.put("/api/jobs/:id", requireAdmin, async (req, res) => {
    try {
        const updatedJob = await Job.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedJob) {
            return res.status(404).json({
                message: "Job not found"
            });
        }

        res.json({
            message: "Job updated successfully!",
            job: updatedJob
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error updating job"
        });
    }
});


// DELETE JOB - ADMIN ONLY
app.delete("/api/jobs/:id", requireAdmin, async (req, res) => {
    try {
        const deletedJob = await Job.findByIdAndDelete(req.params.id);

        if (!deletedJob) {
            return res.status(404).json({
                message: "Job not found"
            });
        }

        res.json({
            message: "Job deleted successfully!"
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error deleting job"
        });
    }
});


// SUBMIT APPLICATION - LOGIN REQUIRED
app.post("/api/applications", requireLogin, async (req, res) => {
    try {
        const user = await User.findById(req.session.userId);

        if (!user) {
            return res.status(401).json({
                message: "Please login again!"
            });
        }

        if (!req.body.appliedJob) {
            return res.status(400).json({
                message: "Job title is required!"
            });
        }

        const newApplication = new Application({
            userId: user._id,
            applicantName: user.fullName,
            applicantEmail: user.email,
            appliedJob: req.body.appliedJob,
            coverLetter: req.body.coverLetter || ""
        });

        await newApplication.save();

        res.status(201).json({
            message: "Application submitted successfully!"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error submitting application"
        });
    }
});


// GET USER'S OWN APPLICATIONS
app.get("/api/my-applications", requireLogin, async (req, res) => {
    try {
        const applications = await Application.find({
            userId: req.session.userId
        }).sort({
            appliedAt: -1
        });

        res.json(applications);

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error loading your applications"
        });
    }
});


// GET ALL APPLICATIONS - ADMIN ONLY
app.get("/api/applications", requireAdmin, async (req, res) => {
    try {
        const applications = await Application.find().sort({
            appliedAt: -1
        });

        res.json(applications);
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Error loading applications"
        });
    }
});


// UPDATE APPLICATION STATUS - ADMIN ONLY
app.put(
    "/api/applications/:id/status",
    requireAdmin,
    async (req, res) => {
        try {
            const allowedStatuses = [
                "Pending",
                "Shortlisted",
                "Rejected"
            ];

            if (!allowedStatuses.includes(req.body.status)) {
                return res.status(400).json({
                    message: "Invalid application status"
                });
            }

            const application = await Application.findByIdAndUpdate(
                req.params.id,
                { status: req.body.status },
                { new: true, runValidators: true }
            );

            if (!application) {
                return res.status(404).json({
                    message: "Application not found"
                });
            }

            res.json({
                message: "Application status updated successfully!",
                application
            });

        } catch (error) {
            console.log(error);
            res.status(500).json({
                message: "Error updating application status"
            });
        }
    }
);


// ADMIN PAGE - ADMIN ONLY
app.get("/admin.html", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.redirect("/login.html");
        }

        const user = await User.findById(req.session.userId);

        if (!user || user.role !== "admin") {
            return res.status(403).send(
                "Access denied! This page is for Admin only."
            );
        }

        res.sendFile(path.join(__dirname, "admin.html"));

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to open Admin Panel.");
    }
});


// SERVE OTHER FRONTEND FILES
app.use(express.static(__dirname));


// START SERVER
mongoose.connection.once("open", async () => {
    console.log("MongoDB Connected Successfully!");

    try {
        // Existing users get normal user role by default
        await User.updateMany(
            { role: { $exists: false } },
            { $set: { role: "user" } }
        );

        const count = await Job.countDocuments();

        if (count === 0) {
            await Job.insertMany([
                {
                    title: "Frontend Developer",
                    company: "ABC Technologies",
                    location: "Delhi",
                    salary: "₹20,000 - ₹30,000",
                    jobType: "Full Time"
                },
                {
                    title: "Web Developer",
                    company: "XYZ Solutions",
                    location: "Remote",
                    salary: "₹25,000 - ₹35,000",
                    jobType: "Full Time"
                },
                {
                    title: "Graphic Designer",
                    company: "Creative Studio",
                    location: "Mumbai",
                    salary: "₹18,000 - ₹25,000",
                    jobType: "Full Time"
                },
                {
                    title: "Data Entry Operator",
                    company: "Data Solutions",
                    location: "Delhi",
                    salary: "₹15,000 - ₹20,000",
                    jobType: "Full Time"
                },
                {
                    title: "Python Developer",
                    company: "Tech Solutions",
                    location: "Remote",
                    salary: "₹25,000 - ₹35,000",
                    jobType: "Full Time"
                }
            ]);
        }

        app.listen(PORT, () => {
            console.log(
                `JobConnect server running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.log("Database Error:", error);
    }
});
