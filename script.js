
let allJobs = [];

// LOAD JOBS
async function loadJobs() {
    try {
        const response = await fetch("/api/jobs");
        allJobs = await response.json();
        displayJobs(allJobs);
    } catch (error) {
        document.getElementById("jobList").innerHTML =
            "Unable to load jobs.";
    }
}

// DISPLAY JOBS
function displayJobs(jobs) {
    const jobList = document.getElementById("jobList");
    jobList.innerHTML = "";

    if (jobs.length === 0) {
        jobList.innerHTML = "No jobs found!";
        return;
    }

    jobs.forEach(function(job) {
        const card = document.createElement("div");
        card.className = "job-card";

        card.innerHTML = `
            <h3>${job.title}</h3>
            <p>Company: ${job.company}</p>
            <p>Location: ${job.location}</p>
            <p>Salary: ${job.salary}</p>
            <p>Job Type: ${job.jobType}</p>
            <button class="apply-button">Apply Now</button>
            <button class="save-button">Save Job</button>
        `;

        card.querySelector(".apply-button").addEventListener("click", function() {
            applyJob(job.title);
        });

        card.querySelector(".save-button").addEventListener("click", function() {
            saveJob(job.title);
        });

        jobList.appendChild(card);
    });
}

// SEARCH JOBS
function searchJobs() {
    let search = document.getElementById("jobSearch").value.toLowerCase().trim();

    let filteredJobs = allJobs.filter(function(job) {
        return job.title.toLowerCase().includes(search) ||
            job.company.toLowerCase().includes(search) ||
            job.location.toLowerCase().includes(search);
    });

    displayJobs(filteredJobs);
}

// CATEGORY FILTER
function filterCategory(category) {
    let filteredJobs = allJobs.filter(function(job) {
        let title = job.title.toLowerCase();

        if (category === "web") {
            return title.includes("frontend") || title.includes("web developer");
        }

        if (category === "design") {
            return title.includes("design");
        }

        if (category === "data") {
            return title.includes("data");
        }

        if (category === "python") {
            return title.includes("python");
        }

        return false;
    });

    displayJobs(filteredJobs);
}

// APPLY FOR JOB
function applyJob(jobName) {
    document.getElementById("applicationForm").style.display = "block";
    document.getElementById("appliedJob").value = jobName;

    document.getElementById("applicationForm").scrollIntoView({
        behavior: "smooth"
    });
}

// CLOSE FORM
function closeApplication() {
    document.getElementById("applicationForm").style.display = "none";
}

// SUBMIT APPLICATION TO DATABASE
document.getElementById("applyForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const applicationData = {
        applicantName: document.getElementById("applicantName").value,
        applicantEmail: document.getElementById("applicantEmail").value,
        appliedJob: document.getElementById("appliedJob").value,
        coverLetter: document.getElementById("coverLetter").value
    };

    try {
        const response = await fetch("/api/applications", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(applicationData)
        });

        const result = await response.json();

        if (response.ok) {
            alert("Application submitted successfully!");
            this.reset();
            closeApplication();
        } else {
            alert(result.message || "Application failed!");
        }

    } catch (error) {
        alert("Server connection failed!");
    }
});

// SAVE JOB
function saveJob(jobName) {
    let savedJobs = JSON.parse(localStorage.getItem("savedJobs")) || [];

    if (savedJobs.includes(jobName)) {
        alert("This job is already saved!");
    } else {
        savedJobs.push(jobName);
        localStorage.setItem("savedJobs", JSON.stringify(savedJobs));
        alert(jobName + " saved successfully!");
    }
}

// LOAD JOBS WHEN PAGE OPENS
loadJobs();
