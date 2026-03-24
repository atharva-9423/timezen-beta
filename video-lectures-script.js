const subjects = [
    {
        id: "physics",
        name: "Physics",
        icon: "⚛️",
        iconColor: "78, 205, 196",
        description: "Learn fundamental physics concepts",
    },
    {
        id: "lac-m1",
        name: "LAC M-1",
        icon: "📐",
        iconColor: "255, 107, 107",
        description: "Linear Algebra and Calculus",
    },
    {
        id: "engineering-mechanics",
        name: "Engineering Mechanics",
        icon: "⚙️",
        iconColor: "108, 92, 231",
        description: "Mechanics and dynamics",
    },
    {
        id: "fundamentals-electronics",
        name: "Fundamentals of Electronics",
        icon: "💡",
        iconColor: "255, 165, 2",
        description: "Basic electronics and circuits",
    },
    {
        id: "pps",
        name: "PPS",
        icon: "💻",
        iconColor: "84, 160, 255",
        description: "Programming Problem Solving",
    },
    {
        id: "fundamentals-electrical",
        name: "Fundamentals of Electrical",
        icon: "⚡",
        iconColor: "253, 203, 110",
        description: "Electrical engineering basics",
    },
    {
        id: "chemistry",
        name: "Chemistry",
        icon: "🧪",
        iconColor: "86, 171, 145",
        description: "Chemical reactions and formulas",
    },
    {
        id: "system-mechanical-engineering",
        name: "System of Mechanical Engineering",
        icon: "🔧",
        iconColor: "9, 132, 227",
        description: "Mechanical systems and design",
    },
];

let currentSubject = null;
let currentVideoUrl = null;
let plyrPlayer = null;

window.addEventListener("DOMContentLoaded", () => {
    console.log("Video lectures page loaded");
    if (window.location.pathname.includes("video-lectures.html")) {
        const grid = document.getElementById("subjectsGrid");
        if (grid) {
            loadSubjectCards();
        }
    }
});

async function loadSubjectCards() {
    const grid = document.getElementById("subjectsGrid");
    if (!grid) {
        console.log("subjectsGrid not found, skipping load");
        return;
    }

    // Phase 1: Render immediately with skeleton badges
    let html = "";
    subjects.forEach((subject, index) => {
        html += `
            <div class="subject-card" onclick="openSubject('${subject.id}')" style="animation-delay: ${index * 0.05}s">
                <div class="subject-card-icon-wrapper" style="background: rgba(${subject.iconColor || '124, 58, 237'}, 0.1); color: rgb(${subject.iconColor || '124, 58, 237'})">
                    ${subject.icon}
                </div>
                <h3 class="subject-card-title">${subject.name}</h3>
                <p class="subject-card-description">${subject.description}</p>
                <div class="video-count-badge skeleton-badge" id="badge-${subject.id}"></div>
            </div>
        `;
    });
    grid.innerHTML = html;

    // Phase 2: Fetch all counts in parallel and update DOM
    try {
        const countPromises = subjects.map(async (subject) => {
            const count = await getVideoCount(subject.id);
            return { id: subject.id, count };
        });

        const results = await Promise.all(countPromises);

        results.forEach(({ id, count }) => {
            const badge = document.getElementById(`badge-${id}`);
            if (badge) {
                badge.className = "video-count-badge"; // Remove skeleton class
                badge.textContent = `${count} video${count !== 1 ? "s" : ""}`;
            }
        });
    } catch (error) {
        console.error("Error updating video counts:", error);
        // Fallback for errors
        subjects.forEach(subject => {
            const badge = document.getElementById(`badge-${subject.id}`);
            if (badge && badge.classList.contains("skeleton-badge")) {
                badge.className = "video-count-badge";
                badge.textContent = "- videos";
            }
        });
    }
}

async function getVideoCount(subjectId) {
    try {
        const videosRef = database.ref(`videoLectures/${subjectId}`);
        const snapshot = await videosRef.once("value");
        if (snapshot.exists()) {
            return Object.keys(snapshot.val()).length;
        }
        return 0;
    } catch (error) {
        console.error("Error getting video count:", error);
        return 0;
    }
}

window.openSubject = async function (subjectId) {
    currentSubject = subjects.find((s) => s.id === subjectId);
    if (!currentSubject) return;

    document.getElementById("subjectViewTitle").textContent =
        currentSubject.name;

    showPage("subject-videos");
    await loadSubjectVideos(subjectId);
};

async function loadSubjectVideos(subjectId) {
    const videosContainer = document.getElementById("videosContainer");

    try {
        videosContainer.innerHTML =
            '<div class="loading-videos"><div class="loading-spinner"></div><p>Loading videos...</p></div>';

        const videosRef = database.ref(`videoLectures/${subjectId}`);
        const snapshot = await videosRef.once("value");

        if (snapshot.exists()) {
            const videos = snapshot.val();
            const videosArray = Object.values(videos).sort(
                (a, b) => b.timestamp - a.timestamp,
            );

            let html = "";
            videosArray.forEach((video, index) => {
                const date = new Date(video.timestamp);
                const dateStr = date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                });

                html += `
          <div class="premium-video-card" onclick="playVideo('${video.driveFileId}', '${escapeHtml(video.title)}')" style="animation-delay: ${index * 0.05}s">
            <div class="premium-video-thumbnail" style="background-image: url('https://drive.google.com/thumbnail?id=${video.driveFileId}&sz=w800'); background-size: cover; background-position: center;">
              <div class="play-icon" style="background: rgba(0,0,0,0.5); backdrop-filter: blur(4px);">
                <i class="ph ph-play-fill"></i>
              </div>
            </div>
            <div class="premium-video-info">
              <h4 class="premium-video-title">${video.title}</h4>
              <div class="premium-video-date">
                ${dateStr}
              </div>
            </div>
          </div>
        `;
            });

            videosContainer.innerHTML = html;
        } else {
            videosContainer.innerHTML = `
        <div class="empty-videos">
          <div class="empty-icon">📹</div>
          <h3>No videos yet</h3>
          <p>Video lectures for ${currentSubject.name} will be added soon!</p>
        </div>
      `;
        }
    } catch (error) {
        console.error("Error loading videos:", error);
        videosContainer.innerHTML = `
      <div class="error-state">
        <p>Error loading videos. Please try again.</p>
        <button onclick="loadSubjectVideos('${subjectId}')" class="retry-btn">Retry</button>
      </div>
    `;
    }
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML.replace(/'/g, "\\'").replace(/"/g, '\\"');
}

window.playVideo = function (driveFileId, videoTitle) {
    document.getElementById("videoPlayerTitle").textContent = videoTitle;

    const videoContainer = document.querySelector(".video-player-container");
    const previewUrl = `https://drive.google.com/file/d/${driveFileId}/preview`;

    videoContainer.innerHTML = `
      <iframe 
        src="${previewUrl}"
        width="100%"
        height="100%"
        allow="autoplay; fullscreen"
        allowfullscreen
        frameborder="0"
        style="border-radius: 12px; border: none; min-height: 400px; width: 100%; height: 100%;"
      ></iframe>
  `;

    showPage("video-player");
};

window.closeVideoPlayer = function () {
    const videoContainer = document.querySelector(".video-player-container");
    videoContainer.innerHTML = "";

    if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
    }

    showPage("subject-videos");
};

window.backToSubjects = function () {
    showPage("subjects-list");
    loadSubjectCards();
};

window.backToVideos = function () {
    const videoContainer = document.querySelector(".video-player-container");
    videoContainer.innerHTML = "";

    if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
    }

    showPage("subject-videos");
};

function showPage(pageId) {
    const pages = document.querySelectorAll(".video-page-section");
    pages.forEach((page) => page.classList.remove("active"));

    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add("active");
    }
}

window.toggleFullscreen = function () {
    const wrapper = document.querySelector(".custom-video-wrapper");
    const fallback = document.getElementById("fallbackPlayer");
    const element = wrapper && wrapper.style.display !== 'none' ? wrapper : fallback;

    if (!element) return;

    if (!document.fullscreenElement) {
        if (element.requestFullscreen) {
            element.requestFullscreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }

        if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => { });
        }
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
        if (screen.orientation && screen.orientation.unlock) {
            screen.orientation.unlock();
        }
    }
};
