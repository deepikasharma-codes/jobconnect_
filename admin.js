
const jobForm = document.getElementById("jobForm");
const adminJobList = document.getElementById("adminJobList");
const applicationList = document.getElementById("applicationList");

// ADD NEW JOB
jobForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const job = {
        title: document.getElementById("title").value,
        company: document.getElementById("company").value,
        location: document.getElementById("location").value,
        salary: document.getElementById("salary").value,
        jobType: document.getElementById("jobType").value
    };

    try {
        const response = await fetch("/api/jobs", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(job)
        });

        const result = await response.json();

        if (response.ok) {
            alert("Job added successfully!");
            jobForm.reset();
            loadJobs();
        } else {
            alert(result.message || "Unable to add job!");
        }
    } catch (error) {
        alert("Server error!");
    }
});


// LOAD ALL JOBS
async function loadJobs() {
    try {
        const response = await fetch("/api/jobs");
        const jobs = await response.json();

        adminJobList.innerHTML = "";

        jobs.forEach(function (job) {
            const card = document.createElement("div");
            card.className = "admin-job-card";

            const heading = document.createElement("h3");
            heading.textContent = job.title;

            const details = document.createElement("p");
            details.textContent =
                job.company + " | " + job.location +
                " | " + job.salary + " | " + job.jobType;

            const editButton = document.createElement("button");
            editButton.textContent = "Edit Job";
            editButton.className = "edit-button";

            editButton.addEventListener("click", function () {
                editJob(job);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete Job";
            deleteButton.className = "delete-button";

            deleteButton.addEventListener("click", function () {
                deleteJob(job._id);
            });

            card.appendChild(heading);
            card.appendChild(details);
            card.appendChild(editButton);
            card.appendChild(deleteButton);

            adminJobList.appendChild(card);
        });

    } catch (error) {
        adminJobList.textContent = "Unable to load jobs.";
    }
}


// EDIT JOB
function editJob(job) {
    adminJobList.innerHTML = "";

    const form = document.createElement("div");
    form.className = "edit-form";

    const fields = [
        { name: "title", value: job.title },
        { name: "company", value: job.company },
        { name: "location", value: job.location },
        { name: "salary", value: job.salary },
        { name: "jobType", value: job.jobType }
    ];

    const inputs = {};

    fields.forEach(function (field) {
        const input = document.createElement("input");
        input.type = "text";
        input.value = field.value || "";
        input.placeholder = field.name;
        inputs[field.name] = input;
        form.appendChild(input);
    });

    const updateButton = document.createElement("button");
    updateButton.textContent = "Update Job";
    updateButton.className = "update-button";

    updateButton.addEventListener("click", async function () {
        const updatedJob = {
            title: inputs.title.value,
            company: inputs.company.value,
            location: inputs.location.value,
            salary: inputs.salary.value,
            jobType: inputs.jobType.value
        };

        try {
            const response = await fetch("/api/jobs/" + job._id, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updatedJob)
            });

            const result = await response.json();

            if (response.ok) {
                alert("Job updated successfully!");
                loadJobs();
            } else {
                alert(result.message || "Unable to update job!");
            }
        } catch (error) {
            alert("Server error!");
        }
    });

    const cancelButton = document.createElement("button");
    cancelButton.textContent = "Cancel";
    cancelButton.className = "cancel-button";
    cancelButton.addEventListener("click", loadJobs);

    form.appendChild(updateButton);
    form.appendChild(cancelButton);

    adminJobList.appendChild(form);
}


// DELETE JOB
async function deleteJob(id) {
    if (!confirm("Are you sure you want to delete this job?")) {
        return;
    }

    try {
        const response = await fetch("/api/jobs/" + id, {
            method: "DELETE"
        });

        const result = await response.json();

        if (response.ok) {
            alert("Job deleted successfully!");
            loadJobs();
        } else {
            alert(result.message || "Unable to delete job!");
        }
    } catch (error) {
        alert("Server error!");
    }
}


// LOAD APPLICATIONS
async function loadApplications() {
    try {
        const response = await fetch("/api/applications");
        const applications = await response.json();

        applicationList.innerHTML = "";

        if (applications.length === 0) {
            applicationList.textContent = "No applications received yet.";
            return;
        }

        applications.forEach(function (application) {
            const card = document.createElement("div");
            card.className = "application-card";

            const name = document.createElement("h3");
            name.textContent = "Applicant: " + application.applicantName;

            const email = document.createElement("p");
            email.textContent = "Email: " + application.applicantEmail;

            const job = document.createElement("p");
            job.textContent = "Applied Job: " + application.appliedJob;

            const coverLetter = document.createElement("p");
            coverLetter.textContent =
                "Cover Letter: " + application.coverLetter;

            const statusLabel = document.createElement("p");
            statusLabel.textContent = "Application Status:";

            const statusSelect = document.createElement("select");
            statusSelect.className = "status-select";

            const statuses = ["Pending", "Shortlisted", "Rejected"];

            statuses.forEach(function (status) {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status;
                statusSelect.appendChild(option);
            });

            statusSelect.value = application.status || "Pending";

            statusSelect.addEventListener("change", async function () {
                try {
                    const updateResponse = await fetch(
                        "/api/applications/" + application._id + "/status",
                        {
                            method: "PUT",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                status: statusSelect.value
                            })
                        }
                    );

                    const result = await updateResponse.json();

                    if (updateResponse.ok) {
                        alert("Application status updated successfully!");
                    } else {
                        alert(result.message || "Unable to update status!");
                        statusSelect.value = application.status || "Pending";
                    }

                } catch (error) {
                    alert("Server error!");
                    statusSelect.value = application.status || "Pending";
                }
            });

            card.appendChild(name);
            card.appendChild(email);
            card.appendChild(job);
            card.appendChild(coverLetter);
            card.appendChild(statusLabel);
            card.appendChild(statusSelect);

            applicationList.appendChild(card);
        });

    } catch (error) {
        applicationList.textContent = "Unable to load applications.";
    }
}


// LOAD DATA WHEN ADMIN PAGE OPENS
loadJobs();
loadApplications();
