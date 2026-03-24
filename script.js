// Flag to track if schedule modal has been shown on this page load
let scheduleModalShownOnLoad = false;

function goToPage(pageName, addToHistory = true) {
  const pages = document.querySelectorAll('.page');
  const targetPage = document.getElementById(pageName + '-page');
  const timelinePage = document.getElementById('timeline-page');
  const profilePage = document.getElementById('profile-page');

  // Handle Study Materials Subjects page
  if (pageName === 'study-materials-subjects') {
    // Ensure study materials are loaded
    if (!studyMaterialsListenerInitialized) {
      loadStudyMaterials();
    }
    // Refresh the subjects grid when navigating to this page
    setTimeout(() => {
      updateSubjectMaterialsGrid();
    }, 100);
  }

  // Handle Zen AI page with loading animation
  if (pageName === 'zen-ai') {
    // Lazy load Groq config when accessing Zen AI
    loadGroqConfig();

    // Save current chat before navigating away
    if (currentChatId && zenAIChatHistory.length > 0) {
      saveCurrentChat();
    }

    // Start a new chat when entering Zen AI
    currentChatId = Date.now().toString();
    zenAIChatHistory = [];

    // Hide all pages first
    pages.forEach(page => {
      page.classList.remove('active', 'fade-in');
    });

    // Show zen-ai page
    if (targetPage) {
      targetPage.classList.add('active');
    }

    // Trigger loading animation
    const loadingOverlay = document.getElementById('zenAILoadingOverlay');
    if (loadingOverlay) {
      loadingOverlay.classList.add('active');

      // Remove animation class after it completes
      setTimeout(() => {
        loadingOverlay.classList.remove('active');
      }, 2000);
    }

    // Hide bottom navigation on Zen AI page
    const bottomNav = document.getElementById('bottomNav');
    if (bottomNav) {
      bottomNav.classList.add('hidden');
    }

    // Add to browser history
    if (addToHistory) {
      history.pushState({ page: pageName }, '', `#${pageName}`);
    }
    return;
  }

  if (pageName === 'study-materials') {
    // Lazy load study materials when accessing this page
    loadStudyMaterials();
  }

  if (pageName === 'study-materials-subjects') {
    // Lazy load study materials and subjects when accessing this page
    loadStudyMaterials();
    loadDivisionSubjects();
  }

  if (pageName === 'community') {
    // Initialize community page when accessing it
    initCommunityPage();
  }

  if (pageName === 'assignments') {
    // Force reload assignments when accessing this page
    assignmentsListenerInitialized = false;
    loadAssignments();
  }

  if (pageName === 'task-manager') {
    // Load tasks when accessing task manager page
    loadTasks();
  }

  // Handle profile slide transitions
  if (pageName === 'profile') {
    // Show profile with slide-down animation
    profilePage.classList.remove('slide-up');
    profilePage.classList.add('active', 'slide-down');

    // Hide other pages without fade animation
    pages.forEach(page => {
      if (page.id !== 'profile-page') {
        page.classList.remove('active', 'fade-in');
      }
    });
  } else if (document.getElementById('profile-page').classList.contains('active')) {
    // Sliding up from profile to another page
    profilePage.classList.remove('slide-down');
    profilePage.classList.add('slide-up');

    // Wait for animation to complete before hiding profile
    setTimeout(() => {
      profilePage.classList.remove('active', 'slide-up');

      // Show target page without fade animation
      if (targetPage) {
        targetPage.classList.add('active');
      }
    }, 400); // Match animation duration
  } else if (pageName === 'timeline') {
    // Show timeline with slide-in animation
    timelinePage.classList.remove('slide-out');
    timelinePage.classList.add('active', 'slide-in');

    // Hide other pages without fade animation
    pages.forEach(page => {
      if (page.id !== 'timeline-page') {
        page.classList.remove('active', 'fade-in');
      }
    });

    loadTimelineSchedule();
  } else if (pageName === 'master-timetable') {
    // Load master timetable when navigating to it
    pages.forEach(page => {
      page.classList.remove('active', 'fade-in');
    });

    if (targetPage) {
      targetPage.classList.add('active', 'fade-in');
    }

    // Load division cards view (will add to history if needed)
    loadMasterDivisionCards('MON', addToHistory);
  } else if (document.getElementById('timeline-page').classList.contains('active')) {
    // Sliding out from timeline to another page
    timelinePage.classList.remove('slide-in');
    timelinePage.classList.add('slide-out');

    // Wait for animation to complete before hiding timeline
    setTimeout(() => {
      timelinePage.classList.remove('active', 'slide-out');

      // Show target page without fade animation
      if (targetPage) {
        targetPage.classList.add('active');
      }
    }, 400); // Match animation duration
  } else {
    // Normal navigation between non-timeline pages
    pages.forEach(page => {
      page.classList.remove('active', 'fade-in');
    });

    if (targetPage) {
      targetPage.classList.add('active', 'fade-in');
    }
  }

  // Add to browser history for back button support
  // Skip adding to history for master-timetable as it will be handled by loadMasterDivisionCards
  if (addToHistory && pageName !== 'master-timetable') {
    history.pushState({ page: pageName }, '', `#${pageName}`);
  }

  // Emit custom event after navigation is complete
  window.dispatchEvent(new CustomEvent('page:navigated', {
    detail: { page: pageName }
  }));

  // Bottom nav: hide on welcome/login/auth/verification pages, show on all others
  const bottomNav = document.getElementById('bottomNav');
  if (bottomNav) {
    const hiddenPages = ['welcome', 'login', 'auth', 'verification-pending', 'community', 'zen-ai'];
    if (hiddenPages.includes(pageName)) {
      bottomNav.classList.add('hidden');
    } else {
      bottomNav.classList.remove('hidden');
      bottomNav.style.display = 'flex';
    }

    // Update active state on bottom nav
    const navItems = bottomNav.querySelectorAll('.bottom-nav-item');
    navItems.forEach(item => {
      item.classList.remove('active');
      // Show label only for active item
      const label = item.querySelector('.bottom-nav-label');
      if (label) label.style.display = 'none';
    });

    // Find matching nav item and set it active
    const activeItem = bottomNav.querySelector(`[data-page="${pageName}"]`);
    if (activeItem) {
      activeItem.classList.add('active');
      const label = activeItem.querySelector('.bottom-nav-label');
      if (label) label.style.display = 'inline';
    }
  }
}

// Handle browser back/forward navigation
window.addEventListener('popstate', function (event) {
  // Check if notification modal is open
  const notificationDropdown = document.getElementById('notificationDropdown');
  if (notificationDropdown && notificationDropdown.classList.contains('active')) {
    closeNotifications();
    return;
  }

  // Check if user is logged in
  const userData = localStorage.getItem('userSession');
  const currentPage = document.querySelector('.page.active')?.id;

  // If user is logged in and trying to go back from home page
  if (userData && currentPage === 'home-page') {
    // Check if they're trying to go to welcome or login
    if (event.state && (event.state.page === 'welcome' || event.state.page === 'login')) {
      // Prevent going back, stay on home page
      history.pushState({ page: 'home' }, '', '#home');
      return;
    }
    // If no state (going to welcome), also prevent
    if (!event.state) {
      history.pushState({ page: 'home' }, '', '#home');
      return;
    }
  }

  if (event.state && event.state.page) {
    // Handle master timetable page with sub-views
    if (event.state.page === 'master-timetable') {
      goToPage('master-timetable', false);

      // Restore the correct view state
      if (event.state.view === 'division' && event.state.division) {
        // Show division detail view
        showDivisionSchedule(event.state.division, event.state.day || 'MON', false);
      } else {
        // Show division grid view
        loadMasterDivisionCards(event.state.day || 'MON', false);
      }
    } else {
      goToPage(event.state.page, false);
    }
  } else {
    // If no state, check the hash
    const hash = window.location.hash.substring(1);
    if (hash) {
      if (hash === 'master-timetable') {
        goToPage(hash, false);
        loadMasterDivisionCards('MON', false);
      } else {
        goToPage(hash, false);
      }
    } else {
      // Only go to welcome if user is not logged in
      if (userData) {
        goToPage('home', false);
      } else {
        goToPage('welcome', false);
      }
    }
  }
});

// Set initial history state on page load
window.addEventListener('load', function () {
  const hash = window.location.hash.substring(1);
  const currentPage = hash || 'welcome';
  history.replaceState({ page: currentPage }, '', `#${currentPage}`);
});

// Intro animation function
async function playIntroAnimation() {
  const overlay = document.getElementById('introAnimation');
  const step1 = document.querySelector('.intro-step-1');
  const step2 = document.querySelector('.intro-step-2');
  const step3 = document.querySelector('.intro-step-3');
  const step4 = document.querySelector('.intro-step-4');
  const step5 = document.querySelector('.intro-step-5');
  const step6 = document.querySelector('.intro-step-6');
  const step7 = document.querySelector('.intro-step-7');

  // Load custom intro music from Firebase
  let audioSource = 'attached_assets/lv_0_20251113200122_1763044463179.mp3'; // Default

  try {
    const musicRef = database.ref('config/introMusic');
    const snapshot = await musicRef.once('value');

    if (snapshot.exists()) {
      const music = snapshot.val();
      audioSource = music.audioData;
    }
  } catch (error) {
    console.log('Failed to load custom intro music, using default:', error);
  }

  // Pick and prepare background music for later
  BackgroundAudioManager.init();

  // Create and play theme song
  const themeAudio = new Audio(audioSource);
  themeAudio.volume = 1.0;
  themeAudio.play().catch(err => console.log('Audio playback failed:', err));

  // Start fade out after 13 seconds (2.5 seconds before animation ends)
  setTimeout(() => {
    const fadeOutDuration = 2500; // 2.5 seconds fade out
    const fadeOutInterval = 50; // Update every 50ms
    const steps = fadeOutDuration / fadeOutInterval;
    const volumeDecrement = themeAudio.volume / steps;

    const fadeOut = setInterval(() => {
      if (themeAudio.volume > volumeDecrement) {
        themeAudio.volume = Math.max(0, themeAudio.volume - volumeDecrement);
      } else {
        themeAudio.volume = 0;
        themeAudio.pause();
        clearInterval(fadeOut);
      }
    }, fadeOutInterval);
  }, 13000);

  // Show overlay
  overlay.classList.add('active');

  // Step 1: Introducing TimeZen
  step1.style.animation = 'blurFadeIn 0.8s ease forwards';

  setTimeout(() => {
    step1.style.animation = 'blurFadeOut 0.8s ease forwards';

    setTimeout(() => {
      step1.style.display = 'none';

      // Step 2: Meet our Team
      step2.style.animation = 'blurFadeIn 0.8s ease forwards';

      setTimeout(() => {
        step2.style.animation = 'blurFadeOut 0.8s ease forwards';

        setTimeout(() => {
          step2.style.display = 'none';

          // Step 3: Founder name
          step3.style.animation = 'blurFadeIn 0.8s ease forwards';

          setTimeout(() => {
            step3.style.animation = 'blurFadeOut 0.8s ease forwards';

            setTimeout(() => {
              step3.style.display = 'none';

              // Step 4: Co-Founder
              step4.style.animation = 'blurFadeIn 0.8s ease forwards';

              setTimeout(() => {
                step4.style.animation = 'blurFadeOut 0.8s ease forwards';

                setTimeout(() => {
                  step4.style.display = 'none';

                  // Step 5: Data Scientist and Analyst
                  step5.style.animation = 'blurFadeIn 0.8s ease forwards';

                  setTimeout(() => {
                    step5.style.animation = 'blurFadeOut 0.8s ease forwards';

                    setTimeout(() => {
                      step5.style.display = 'none';

                      // Step 6: Testing & Quality Analyst
                      step6.style.animation = 'blurFadeIn 0.8s ease forwards';

                      setTimeout(() => {
                        step6.style.animation = 'blurFadeOut 0.8s ease forwards';

                        setTimeout(() => {
                          step6.style.display = 'none';

                          // Step 7: UI Designer
                          step7.style.animation = 'blurFadeIn 0.8s ease forwards';

                          setTimeout(() => {
                            step7.style.animation = 'blurFadeOut 0.8s ease forwards';

                            setTimeout(() => {
                              step7.style.display = 'none';

                              // Navigate to login page immediately (before fade-out)
                              goToPage('login');

                              // Fade out entire overlay
                              overlay.style.animation = 'fadeOut 0.8s ease forwards';

                              setTimeout(() => {
                                overlay.classList.remove('active');
                                overlay.style.animation = '';

                                // Reset all steps for next time
                                step1.style.display = '';
                                step2.style.display = '';
                                step3.style.display = '';
                                step4.style.display = '';
                                step5.style.display = '';
                                step6.style.display = '';
                                step7.style.display = '';
                                step1.style.animation = '';
                                step2.style.animation = '';
                                step3.style.animation = '';
                                step4.style.animation = '';
                                step5.style.animation = '';
                                step6.style.animation = '';
                                step7.style.animation = '';
                              }, 800);
                            }, 800);
                          }, 1200); // Show UI Designer
                        }, 800);
                      }, 1200); // Show Testing & Quality Analyst
                    }, 800);
                  }, 1200); // Show Data Scientist and Analyst
                }, 800);
              }, 1200); // Show Co-Founder
            }, 800);
          }, 1500); // Show founder
        }, 800);
      }, 1500); // Show "Meet our Team"
    }, 800);
  }, 1500); // Show "Introducing TimeZen"

  // After intro animation completes and theme song is fading out, start background music
  setTimeout(() => {
    BackgroundAudioManager.playRandom();
  }, 15000);
}

// Modify the Get Started button to trigger animation
window.playIntroAnimation = playIntroAnimation;

// Check online/offline status
window.addEventListener('online', () => {
  console.log('[App] Back online');
  showToast('Back online! Syncing data...', 'success');
  // Refresh data from Firebase
  if (window.location.hash === '#home' || !window.location.hash) {
    checkAndDisplayNotices();
    loadStudyMaterials();
    updateNextClassCountdown();
  }
});

window.addEventListener('offline', () => {
  console.log('[App] Offline - using cached data');
  showToast('You are offline. Showing cached data.', 'warning');
});

// Don't redirect to offline page - let service worker handle it
// The app will work with cached data

function showToast(message, type = 'warning') {
  const toastContainer = document.getElementById('toast-container');
  if (!toastContainer) return;

  // Immediately remove any existing toast to show second one immediately
  toastContainer.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  // Set Phosphor icon based on type
  let iconClass = 'ph-warning-circle';
  if (type === 'success') iconClass = 'ph-check-circle';
  if (type === 'error') iconClass = 'ph-x-circle';
  if (type === 'info') iconClass = 'ph-info';

  toast.innerHTML = `
    <div class="toast-content">
      <i class="ph ${iconClass} toast-icon-premium"></i>
      <span class="toast-message">${message}</span>
    </div>
    <button class="toast-close-premium" onclick="closeToast(this)">
      <i class="ph ph-x"></i>
    </button>
  `;

  // Add to container
  toastContainer.appendChild(toast);

  // Auto remove after 4 seconds
  setTimeout(() => {
    if (toast.parentElement) {
      closeToast(toast.querySelector('.toast-close-premium'));
    }
  }, 4000);
}

function closeToast(button) {
  if (!button) return;
  const toast = button.closest('.toast');
  if (!toast) return;

  toast.classList.add('hide');

  // Remove from DOM after animation
  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 400); // Slightly longer for the drop-out animation
}

function showAlert(message) {
  showToast(message, 'info');
}

function toggleDropdown(selectName) {
  const selectElement = document.getElementById(`${selectName}-options`).parentElement;
  const optionsElement = document.getElementById(`${selectName}-options`);

  // Close all other dropdowns
  document.querySelectorAll('.custom-select').forEach(select => {
    if (select !== selectElement) {
      select.classList.remove('active');
      select.querySelector('.select-options').classList.remove('active');
    }
  });

  // Toggle current dropdown
  selectElement.classList.toggle('active');
  optionsElement.classList.toggle('active');
}

function selectOption(selectName, value) {
  const selectElement = document.getElementById(`${selectName}-options`).parentElement;
  const valueElement = selectElement.querySelector('.select-value');
  const hiddenInput = document.getElementById(selectName);

  // Update displayed value
  valueElement.textContent = value;
  valueElement.removeAttribute('data-placeholder');

  // Update hidden input
  hiddenInput.value = value;

  // Remove selected class from all options
  selectElement.querySelectorAll('.select-option').forEach(option => {
    option.classList.remove('selected');
  });

  // Add selected class to clicked option
  event.target.classList.add('selected');

  // Close dropdown
  selectElement.classList.remove('active');
  document.getElementById(`${selectName}-options`).classList.remove('active');
}

// Generate or retrieve device ID
function getDeviceId() {
  let deviceId = localStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
}

function updateGlowIntensity(value) {
  const intensity = value / 100;
  document.documentElement.style.setProperty('--glow-opacity', intensity);
  const glowSlider = document.getElementById('glowSlider');
  if (glowSlider) {
    glowSlider.value = value;
    glowSlider.style.setProperty('--value', value + '%');
    // Force the background update by directly setting the background style
    // The previous implementation used linear-gradient which is correct for filling the left side
    glowSlider.style.background = `linear-gradient(to right, var(--primary-purple) 0%, var(--primary-purple) ${value}%, #45474b ${value}%, #45474b 100%)`;
  }
  const glowValueSpan = document.getElementById('glowValue');
  if (glowValueSpan) {
    glowValueSpan.textContent = value + '%';
  }
}

// Add this to your existing window.onload or DOMContentLoaded if you have one
// If not, this is fine as is
document.addEventListener('DOMContentLoaded', () => {
  const glowSlider = document.getElementById('glowSlider');
  if (glowSlider) {
    updateGlowIntensity(glowSlider.value);
  }
});

// Record login in Firebase RTDB
function recordLoginInFirebase(userData) {
  const deviceId = getDeviceId();
  const loginRef = database.ref('logins/' + deviceId);

  // Also fetch and save the current app version
  database.ref('appConfig/version').once('value').then((versionSnapshot) => {
    if (versionSnapshot.exists()) {
      const currentVersion = versionSnapshot.val();
      localStorage.setItem('appVersion', currentVersion);
      console.log('App version synced:', currentVersion);
    }
  }).catch((error) => {
    console.error('Error fetching app version:', error);
  });

  // Check if device already exists in database
  loginRef.once('value').then((snapshot) => {
    if (!snapshot.exists()) {
      // Device doesn't exist, register it
      loginRef.set({
        deviceId: deviceId,
        studentName: userData.studentName,
        branch: userData.branch,
        division: userData.division,
        year: userData.year,
        firstLoginTimestamp: firebase.database.ServerValue.TIMESTAMP,
        lastLoginTimestamp: firebase.database.ServerValue.TIMESTAMP,
        loginCount: 1
      }).then(() => {
        console.log('Device registered in Firebase');
      }).catch((error) => {
        console.error('Error registering device:', error);
      });
    } else {
      // Device exists, just update last login timestamp and increment count
      loginRef.update({
        studentName: userData.studentName,
        branch: userData.branch,
        division: userData.division,
        year: userData.year,
        lastLoginTimestamp: firebase.database.ServerValue.TIMESTAMP,
        loginCount: snapshot.val().loginCount + 1
      }).then(() => {
        console.log('Login timestamp updated in Firebase');
      }).catch((error) => {
        console.error('Error updating login:', error);
      });
    }
  }).catch((error) => {
    console.error('Error checking device in Firebase:', error);
  });
}

function handleLogin(event) {
  event.preventDefault();

  const studentName = document.getElementById('student-name').value;
  const branch = document.getElementById('branch').value;
  const division = document.getElementById('division').value;
  const year = document.getElementById('year').value;

  // Validate individual fields with specific messages
  if (!studentName) {
    showToast('Please enter your student name', 'warning');
    return;
  }

  if (!branch) {
    showToast('Please select your branch', 'warning');
    return;
  }

  if (!division) {
    showToast('Please select your division', 'warning');
    return;
  }

  if (!year) {
    showToast('Please select your year', 'warning');
    return;
  }

  // Store user data temporarily in sessionStorage
  const tempUserData = { studentName, branch, division, year };
  sessionStorage.setItem('tempUserData', JSON.stringify(tempUserData));
  console.log('Login Data (temporary):', tempUserData);

  // Redirect to authentication page
  goToPage('auth');
}

// ─── ID Card Verification Functions ───────────────────────────────────────

let selectedIDCardBase64 = null;

// Called when user selects/captures an image
function handleIDCardSelected(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    // Resize image client-side to keep base64 manageable
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      const maxWidth = 800;
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round(height * maxWidth / width);
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      selectedIDCardBase64 = canvas.toDataURL('image/jpeg', 0.7);

      // Show preview
      const preview = document.getElementById('idCardPreview');
      const placeholder = document.getElementById('idUploadPlaceholder');
      const submitBtn = document.getElementById('submitVerificationBtn');
      const retakeBtn = document.getElementById('retakeBtn');
      preview.src = selectedIDCardBase64;
      preview.style.display = 'block';
      placeholder.style.display = 'none';
      submitBtn.style.display = 'flex';
      retakeBtn.style.display = 'block';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function retakeIDCard() {
  selectedIDCardBase64 = null;
  const preview = document.getElementById('idCardPreview');
  const placeholder = document.getElementById('idUploadPlaceholder');
  const submitBtn = document.getElementById('submitVerificationBtn');
  const retakeBtn = document.getElementById('retakeBtn');
  preview.src = '';
  preview.style.display = 'none';
  placeholder.style.display = 'flex';
  submitBtn.style.display = 'none';
  retakeBtn.style.display = 'none';
  document.getElementById('idCardInput').value = '';
}

// Called when user taps "Submit for Verification"
function handleIDCardSubmit() {
  if (!selectedIDCardBase64) {
    showToast('Please select or capture your ID card photo first', 'warning');
    return;
  }

  const deviceId = getDeviceId();
  const tempUserData = JSON.parse(sessionStorage.getItem('tempUserData') || '{}');

  if (!tempUserData.studentName) {
    showToast('Session expired. Please go back and fill in your details again.', 'error');
    goToPage('login');
    return;
  }

  const submitBtn = document.getElementById('submitVerificationBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  const verificationData = {
    deviceId: deviceId,
    studentName: tempUserData.studentName,
    branch: tempUserData.branch,
    division: tempUserData.division,
    year: tempUserData.year,
    idCardBase64: selectedIDCardBase64,
    status: 'pending',
    submittedAt: firebase.database.ServerValue.TIMESTAMP
  };

  database.ref('verifications/' + deviceId).set(verificationData)
    .then(() => {
      console.log('Verification submitted');
      sessionStorage.removeItem('tempUserData');
      selectedIDCardBase64 = null;
      goToPage('verification-pending');
      startVerificationListener();
      showToast('Submitted! Waiting for admin approval.', 'success');
    })
    .catch((err) => {
      console.error('Error submitting verification:', err);
      showToast('Failed to submit. Please try again.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit for Verification';
    });
}

// Check current verification status on startup
function checkVerificationStatus() {
  return new Promise((resolve) => {
    const deviceId = getDeviceId();
    database.ref('verifications/' + deviceId).once('value').then((snapshot) => {
      if (!snapshot.exists()) {
        resolve('none'); // No submission yet
        return;
      }
      const data = snapshot.val();
      resolve(data.status); // 'pending', 'approved', 'rejected'
    }).catch(() => resolve('none'));
  });
}

// Watch for real-time status changes while on pending page
let verificationListener = null;
function startVerificationListener() {
  const deviceId = getDeviceId();
  if (verificationListener) {
    database.ref('verifications/' + deviceId).off('value', verificationListener);
  }
  verificationListener = database.ref('verifications/' + deviceId).on('value', (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.val();
    updatePendingPageUI(data);

    if (data.status === 'approved') {
      // Auto-approve: save session and go home
      const userData = {
        studentName: data.studentName,
        branch: data.branch,
        division: data.division,
        year: data.year,
        deviceId: data.deviceId,
        verified: true
      };
      localStorage.setItem('userSession', JSON.stringify(userData));
      recordLoginInFirebase(userData);

      setTimeout(() => {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) loadingOverlay.classList.add('active');
        setTimeout(() => {
          playFadeOutSound();
          goToPage('home');
          if (loadingOverlay) {
            loadingOverlay.classList.add('fade-out');
            setTimeout(() => loadingOverlay.classList.remove('active', 'fade-out'), 600);
          }
          showToast('You have been approved! Welcome to TimeZen 🎉', 'success');
        }, 300);
      }, 800);
    }
  });
}

function updatePendingPageUI(data) {
  const emoji = document.getElementById('verificationEmoji');
  const title = document.getElementById('verificationTitle');
  const desc = document.getElementById('verificationDesc');
  const badge = document.getElementById('verificationBadgeText');
  const hint = document.getElementById('verificationHint');
  const resubmitBtn = document.getElementById('resubmitBtn');
  const badgeWrap = document.getElementById('verificationBadge');

  if (!emoji) return;

  if (data.status === 'pending') {
    emoji.textContent = '⏳';
    title.textContent = 'Verification in Process';
    desc.textContent = "Your ID card has been submitted. Our team is reviewing it — this usually takes a short while. You'll get access as soon as an admin approves your request.";
    badge.textContent = '🔄 Pending Review';
    badgeWrap.className = 'verification-status-badge pending';
    hint.textContent = 'Please check back later or keep this screen open.';
    if (resubmitBtn) resubmitBtn.style.display = 'none';
  } else if (data.status === 'rejected') {
    emoji.textContent = '❌';
    title.textContent = 'Verification Rejected';
    const reason = data.rejectionReason ? `Reason: "${data.rejectionReason}"` : '';
    desc.textContent = `Your ID card verification was rejected. ${reason} Please re-submit a clear photo of your college ID card.`;
    badge.textContent = '❌ Rejected';
    badgeWrap.className = 'verification-status-badge rejected';
    hint.textContent = 'Please re-submit a clear, well-lit photo of your original college ID card.';
    if (resubmitBtn) resubmitBtn.style.display = 'flex';
  } else if (data.status === 'approved') {
    emoji.textContent = '✅';
    title.textContent = 'Approved!';
    desc.textContent = 'Your identity has been verified. Welcome to TimeZen!';
    badge.textContent = '✅ Approved';
    badgeWrap.className = 'verification-status-badge approved';
    hint.textContent = 'Redirecting you to the app...';
    if (resubmitBtn) resubmitBtn.style.display = 'none';
  }
}

function resubmitVerification() {
  // Clear old rejected status and go to upload page
  const deviceId = getDeviceId();
  database.ref('verifications/' + deviceId).remove()
    .then(() => {
      retakeIDCard();
      goToPage('auth');
    })
    .catch(() => {
      retakeIDCard();
      goToPage('auth');
    });
}

// Legacy function kept for reference - no longer called
function handleAuthentication(event) {
  if (event) event.preventDefault();
  showToast('Please use the ID card upload to verify your identity.', 'info');
}

// Function to play fade out sound effect
function playFadeOutSound() {
  try {
    const audio = new Audio('attached_assets/swoosh-riser-reverb-390309_1760884727578.mp3');
    audio.volume = 0.5; // Set volume to 50%
    audio.play().catch(error => {
      console.log('Audio playback failed:', error);
    });
  } catch (error) {
    console.log('Audio playback not supported:', error);
  }
}

// Function to get current day code (MON, TUE, WED, etc.)
function getCurrentDayCode() {
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const today = new Date().getDay();
  return days[today];
}

// Function to show schedule modal
function showScheduleModal() {
  const modal = document.getElementById('scheduleModal');
  const userData = JSON.parse(localStorage.getItem('userSession') || '{}');

  // Only show modal if user is logged in
  if (!userData.division) {
    return;
  }

  modal.classList.add('active');
  loadTodaySchedule();
}

// Function to close schedule modal
function closeScheduleModal() {
  const modal = document.getElementById('scheduleModal');
  modal.classList.remove('active');
}

// Function to load today's schedule
async function loadTodaySchedule() {
  const container = document.getElementById('scheduleModalBody');
  if (!container) return;

  const userData = JSON.parse(localStorage.getItem('userSession') || '{}');

  if (!userData.division) {
    container.innerHTML = '<div class="schedule-empty">Please login to view schedule</div>';
    return;
  }

  const dayCode = getCurrentDayCode();
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = days[new Date().getDay()];

  // Show loading state
  container.innerHTML = '<div class="schedule-loading">Loading schedule...</div>';

  try {
    const scheduleRef = database.ref(`divisions/${userData.division}/schedules/${dayCode}`);
    const snapshot = await scheduleRef.once('value');

    if (snapshot.exists()) {
      const schedules = snapshot.val();

      // Function to convert 12-hour time to minutes for proper sorting
      const timeToMinutes = (timeStr) => {
        const time = timeStr.split('-')[0].trim();
        const [timePart, period] = time.split(' ');
        let [hours, minutes] = timePart.split(':').map(Number);

        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        return hours * 60 + minutes;
      };

      const schedulesArray = Object.values(schedules).sort((a, b) =>
        timeToMinutes(a.time) - timeToMinutes(b.time)
      );

      let html = `<div class="schedule-day-info">${dayName}</div>`;

      for (const schedule of schedulesArray) {
        const subjectRef = database.ref(`divisions/${userData.division}/subjects/${schedule.subjectId}`);
        const subjectSnapshot = await subjectRef.once('value');
        const subject = subjectSnapshot.exists() ? subjectSnapshot.val() : { name: 'Unknown', teacher: 'Unknown' };

        let slotClass = 'purple';
        if (schedule.type === 'green') {
          slotClass = 'green';
        } else if (schedule.type === 'red') {
          slotClass = 'red';
        }

        html += `
          <div class="schedule-preview-card ${slotClass}">
            <div class="schedule-preview-time">${schedule.time}</div>
            <div class="schedule-preview-info">
              <div class="schedule-preview-subject">${subject.name}</div>
              <div class="schedule-preview-teacher">${subject.teacher}</div>
            </div>
          </div>
        `;
      }

      container.innerHTML = html;
    } else {
      container.innerHTML = `
        <div class="schedule-day-info">${dayName}</div>
        <div class="schedule-empty">
          <p>No classes scheduled for today</p>
          <p class="schedule-empty-emoji">🎉</p>
        </div>
      `;
    }
  } catch (error) {
    console.error('Error loading today\'s schedule:', error);
    container.innerHTML = '<div class="schedule-error">Error loading schedule</div>';
  }
}

// Close dropdowns when clicking outside
document.addEventListener('click', function (event) {
  if (!event.target.closest('.custom-select')) {
    document.querySelectorAll('.custom-select').forEach(select => {
      select.classList.remove('active');
      select.querySelector('.select-options').classList.remove('active');
    });
  }
});

// Centralized function to clean up Firebase listeners
function resetHomeLazyState() {
  // Reset lazy loading flags
  homePageDataLoaded = false;
  scheduleModalShownOnLoad = false;

  // Clear countdown interval
  if (countdownIntervalId) {
    clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }
}

function cleanupFirebaseListeners() {
  const userData = JSON.parse(localStorage.getItem('userSession') || '{}');

  // Detach study materials listeners
  if (studyMaterialsListenerInitialized && userData.division) {
    database.ref(`divisions/${userData.division}/studyMaterials`).off();
    database.ref(`divisions/ALL/studyMaterials`).off();
  }
  studyMaterialsListenerInitialized = false;

  // Detach subjects listeners
  if (subjectsListenerInitialized && userData.division) {
    database.ref(`divisions/${userData.division}/studySubjects`).off();
    database.ref(`divisions/ALL/studySubjects`).off();
  }
  subjectsListenerInitialized = false;
}

function handleLogout() {
  // Wait for the button animation to finish (500ms)
  setTimeout(() => {
    // Show the custom logout modal
    const modal = document.getElementById('logoutModal');
    modal.classList.add('active');
  }, 500);
}

function confirmLogout() {
  // Hide modal
  const modal = document.getElementById('logoutModal');
  modal.classList.remove('active');

  // Clean up Firebase listeners
  cleanupFirebaseListeners();

  // Reset lazy loading state
  resetHomeLazyState();

  // Clear stored session data
  localStorage.removeItem('userSession');

  console.log('User logged out');

  // Redirect to welcome page
  setTimeout(() => {
    goToPage('welcome');
  }, 300);
}

function cancelLogout() {
  // Just hide the modal
  const modal = document.getElementById('logoutModal');
  modal.classList.remove('active');
}

// Profile menu toggle
function toggleProfileMenu() {
  const dropdown = document.getElementById('profileDropdown');
  const backdrop = document.getElementById('profileBackdrop');

  dropdown.classList.toggle('active');
  if (backdrop) {
    backdrop.classList.toggle('active');
  }
}

// Open admin panel
function openAdminPanel() {
  // Get the base path from current URL (works for both local and GitHub Pages)
  const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
  const adminUrl = basePath + 'admin.html';

  // Try opening in new tab first
  const adminWindow = window.open(adminUrl, '_blank');

  // If popup blocked or failed, navigate in same window
  if (!adminWindow || adminWindow.closed || typeof adminWindow.closed === 'undefined') {
    window.location.href = adminUrl;
  }
}

// Open about page
function openAboutPage() {
  // Get the base path from current URL (works for both local and GitHub Pages)
  const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
  const aboutUrl = basePath + 'about.html';

  // Try opening in new tab first
  const aboutWindow = window.open(aboutUrl, '_blank');

  // If popup blocked or failed, navigate in same window
  if (!aboutWindow || aboutWindow.closed || typeof aboutWindow.closed === 'undefined') {
    window.location.href = aboutUrl;
  }
}

// Open GitHub page
function openGithubPage() {
  // Open GitHub profile in new tab
  const githubWindow = window.open('https://github.com/atharva-9423', '_blank');

  // If popup blocked or failed, navigate in same window
  if (!githubWindow || githubWindow.closed || typeof githubWindow.closed === 'undefined') {
    window.location.href = 'https://github.com/atharva-9423';
  }
}

// Close profile menu when clicking outside
document.addEventListener('click', function (event) {
  const profileContainer = document.querySelector('.profile-container');
  const dropdown = document.getElementById('profileDropdown');
  const backdrop = document.getElementById('profileBackdrop');

  if (dropdown && !profileContainer.contains(event.target)) {
    dropdown.classList.remove('active');
    if (backdrop) {
      backdrop.classList.remove('active');
    }
  }
});

// Check app version from Firebase and force logout if version mismatch
function checkAppVersion() {
  return new Promise((resolve) => {
    const versionRef = database.ref('appConfig/version');

    versionRef.once('value').then((snapshot) => {
      if (snapshot.exists()) {
        const firebaseVersion = snapshot.val();
        const localVersion = localStorage.getItem('appVersion');

        // Only force logout if there WAS a version stored and it changed
        // Don't force logout on first login (when localVersion is null)
        if (localVersion && localVersion !== firebaseVersion) {
          console.log('App version mismatch. Forcing logout...');

          // Clean up Firebase listeners before clearing session
          cleanupFirebaseListeners();

          // Reset lazy loading state
          resetHomeLazyState();

          // Clear all localStorage except critical keys (deviceId and adminSession)
          const deviceId = localStorage.getItem('deviceId');
          const adminSession = localStorage.getItem('adminSession');
          localStorage.clear();
          if (deviceId) {
            localStorage.setItem('deviceId', deviceId);
          }
          if (adminSession) {
            localStorage.setItem('adminSession', adminSession);
          }

          // Save new version
          localStorage.setItem('appVersion', firebaseVersion);

          // Force redirect to welcome page
          goToPage('welcome', false);
          resolve(false); // Not allowed to stay logged in
        } else {
          // First time or version matches - just save the version and proceed
          if (!localVersion) {
            console.log('First time - saving app version:', firebaseVersion);
          }
          localStorage.setItem('appVersion', firebaseVersion);
          resolve(true); // Version matches or first time, proceed
        }
      } else {
        // No version set in Firebase yet, just proceed
        console.log('No app version found in Firebase');
        resolve(true);
      }
    }).catch((error) => {
      console.error('Error checking app version:', error);
      resolve(true); // On error, allow login (don't break the app)
    });
  });
}

// Session management
function checkUserSession() {
  // First check app version
  checkAppVersion().then((canProceed) => {
    if (!canProceed) return;

    const savedSession = localStorage.getItem('userSession');

    if (savedSession) {
      const userData = JSON.parse(savedSession);
      console.log('User session found:', userData);
      updateMainProfilePicture();
      const hash = window.location.hash.substring(1);
      if (hash && hash !== 'login' && hash !== 'welcome' && hash !== 'auth' && hash !== 'verification-pending') {
        goToPage(hash, false);
      } else {
        goToPage('home');
      }
    } else {
      // No session — check if they have a pending/rejected verification
      checkVerificationStatus().then((status) => {
        if (status === 'pending' || status === 'rejected') {
          // Get data to populate UI
          const deviceId = getDeviceId();
          database.ref('verifications/' + deviceId).once('value').then((snapshot) => {
            if (snapshot.exists()) {
              updatePendingPageUI(snapshot.val());
            }
          });
          goToPage('verification-pending');
          startVerificationListener();
        }
        // else stay on welcome page (already shown)
      });
    }
  });
}

// Task Manager functionality
let tasksCache = [];
let currentTaskFilter = 'all';
let editingTaskId = null;

function loadTasks() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) return;

  const tasksKey = `tasks_${userData.enrNumber}`;
  const savedTasks = localStorage.getItem(tasksKey);
  tasksCache = savedTasks ? JSON.parse(savedTasks) : [];

  updateTasksGrid();
  updateTasksBadge();
}

function saveTasks() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) return;

  const tasksKey = `tasks_${userData.enrNumber}`;
  localStorage.setItem(tasksKey, JSON.stringify(tasksCache));
  updateTasksBadge();
}

function updateTasksBadge() {
  const badge = document.getElementById('tasksBadge');
  if (!badge) return;

  const pendingCount = tasksCache.filter(t => !t.completed).length;

  if (pendingCount > 0) {
    badge.textContent = ''; // Only show as a dot
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

function filterTasks(filter) {
  currentTaskFilter = filter;

  document.querySelectorAll('#task-manager-page .filter-chip').forEach(chip => {
    chip.classList.remove('active');
  });
  event.target.classList.add('active');

  updateTasksGrid();
}

function updateTasksGrid() {
  const grid = document.getElementById('tasksGrid');
  if (!grid) return;

  let filteredTasks = tasksCache;

  if (currentTaskFilter === 'pending') {
    filteredTasks = tasksCache.filter(t => !t.completed);
  } else if (currentTaskFilter === 'completed') {
    filteredTasks = tasksCache.filter(t => t.completed);
  }

  // Sort: pending first, then by priority (high > medium > low), then by due date
  filteredTasks.sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    const priorityOrder = { high: 3, medium: 2, low: 1 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    }

    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;

    return b.timestamp - a.timestamp;
  });

  if (filteredTasks.length === 0) {
    grid.innerHTML = `
      <div class="notification-empty">
        <p>No ${currentTaskFilter === 'all' ? '' : currentTaskFilter} tasks found</p>
      </div>
    `;
    return;
  }

  let html = '';
  filteredTasks.forEach(task => {
    const dueDate = task.dueDate ? new Date(task.dueDate) : null;
    const dueDateStr = dueDate ? dueDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) : null;

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const isOverdue = dueDate && dueDate < now && !task.completed;

    let priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    let accentColor = '#3B82F6'; // Blue for Low
    if (task.priority === 'high') accentColor = '#EF4444'; // Red for High
    else if (task.priority === 'medium') accentColor = '#FF8C42'; // Orange for Medium

    html += `
      <div class="task-card-premium ${task.completed ? 'completed' : ''}" style="--accent-color: ${accentColor}">
        <div class="card-status-row">
          <span class="task-priority-badge ${task.priority}">${priorityLabel}</span>
          <div class="task-date-badge">
            <i class="ph ph-clock"></i>
            <span>${new Date(task.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
          </div>
        </div>
        
        <h4 class="card-title">${task.title}</h4>
        ${task.description ? `<p class="card-description">${task.description}</p>` : ''}
        
        <div class="card-footer-meta">
          ${dueDateStr ? `
            <div class="due-date-display ${isOverdue ? 'overdue' : ''}">
              <i class="ph ph-calendar-blank"></i>
              <span>${isOverdue ? 'Overdue: ' : 'Due: '}${dueDateStr}</span>
            </div>
          ` : '<div class="flex-spacer"></div>'}
          
          <div class="card-actions">
            <button class="icon-action-btn edit" onclick="editTask('${task.id}')" title="Edit">
              <i class="ph ph-pencil-simple"></i>
            </button>
            <button class="icon-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete">
              <i class="ph ph-trash"></i>
            </button>
            <button class="main-action-toggle ${task.completed ? 'undo' : 'complete'}" onclick="toggleTaskComplete('${task.id}')">
              <i class="ph ${task.completed ? 'ph-arrow-counter-clockwise' : 'ph-check'}"></i>
              <span>${task.completed ? 'Undo' : 'Done'}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  });

  grid.innerHTML = html;
}

function openAddTaskModal() {
  editingTaskId = null;
  const modal = document.getElementById('taskModal');
  const modalTitle = document.getElementById('taskModalTitle');

  modalTitle.textContent = 'Add Task';

  document.getElementById('task-id').value = '';
  document.getElementById('task-title').value = '';
  document.getElementById('task-description').value = '';
  document.getElementById('task-priority').value = 'medium';
  document.getElementById('task-due-date').value = '';

  modal.classList.add('active');
}

function editTask(taskId) {
  editingTaskId = taskId;
  const task = tasksCache.find(t => t.id === taskId);
  if (!task) return;

  const modal = document.getElementById('taskModal');
  const modalTitle = document.getElementById('taskModalTitle');

  modalTitle.textContent = 'Edit Task';

  document.getElementById('task-id').value = task.id;
  document.getElementById('task-title').value = task.title;
  document.getElementById('task-description').value = task.description || '';
  document.getElementById('task-priority').value = task.priority;
  document.getElementById('task-due-date').value = task.dueDate || '';

  modal.classList.add('active');
}

function saveTask(event) {
  event.preventDefault();

  const title = document.getElementById('task-title').value.trim();
  const description = document.getElementById('task-description').value.trim();
  const priority = document.getElementById('task-priority').value;
  const dueDate = document.getElementById('task-due-date').value;

  if (!title) {
    showToast('Please enter a task title', 'warning');
    return;
  }

  if (editingTaskId) {
    const taskIndex = tasksCache.findIndex(t => t.id === editingTaskId);
    if (taskIndex >= 0) {
      tasksCache[taskIndex] = {
        ...tasksCache[taskIndex],
        title,
        description,
        priority,
        dueDate
      };
      showToast('Task updated successfully!', 'success');
    }
  } else {
    const newTask = {
      id: Date.now().toString(),
      title,
      description,
      priority,
      dueDate,
      completed: false,
      timestamp: Date.now()
    };
    tasksCache.push(newTask);
    showToast('Task added successfully!', 'success');
  }

  saveTasks();
  updateTasksGrid();
  closeTaskModal();
}

function closeTaskModal() {
  const modal = document.getElementById('taskModal');
  modal.classList.remove('active');
  editingTaskId = null;
}

function toggleTaskComplete(taskId) {
  const task = tasksCache.find(t => t.id === taskId);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  updateTasksGrid();

  showToast(task.completed ? 'Task marked as complete!' : 'Task marked as pending',
    task.completed ? 'success' : 'info');
}

function deleteTask(taskId) {
  const taskIndex = tasksCache.findIndex(t => String(t.id) === String(taskId));
  if (taskIndex === -1) return;

  const task = tasksCache[taskIndex];
  const confirmModal = document.getElementById('customConfirmModal');
  const confirmBtn = document.getElementById('customConfirmBtn');
  const confirmMsg = document.getElementById('customConfirmMessage');

  if (confirmMsg) {
    confirmMsg.textContent = `Are you sure you want to delete "${task.title}"? This action cannot be undone.`;
  }

  if (confirmModal) {
    confirmModal.classList.add('active');
  }

  // Set up the delete button click handler
  if (confirmBtn) {
    confirmBtn.onclick = () => {
      tasksCache.splice(taskIndex, 1);
      saveTasks();
      updateTasksGrid();
      closeCustomConfirm();
      showToast('Task deleted successfully', 'success');
    };
  }
}

function closeCustomConfirm() {
  const modal = document.getElementById('customConfirmModal');
  if (modal) modal.classList.remove('active');
}

window.filterTasks = filterTasks;
window.openAddTaskModal = openAddTaskModal;
window.editTask = editTask;
window.saveTask = saveTask;
window.closeTaskModal = closeTaskModal;
window.toggleTaskComplete = toggleTaskComplete;
window.deleteTask = deleteTask;
window.closeCustomConfirm = closeCustomConfirm;

// Assignment management
let assignmentsCache = [];
let assignmentsListenerInitialized = false;
let currentAssignmentFilter = 'all';

async function loadAssignments() {
  try {
    const userSession = JSON.parse(localStorage.getItem('userSession'));
    if (!userSession || !userSession.division) {
      console.log('No user session found for assignments');
      updateAssignmentsGrid();
      return;
    }

    if (assignmentsListenerInitialized) {
      // If already initialized, just update the grid
      updateAssignmentsGrid();
      return;
    }
    assignmentsListenerInitialized = true;

    const userDivision = userSession.division;

    const assignmentsRef = database.ref('assignments');

    const updateAssignmentsCache = () => {
      assignmentsRef.once('value').then((snapshot) => {
        assignmentsCache = [];

        if (snapshot.exists()) {
          const assignments = snapshot.val();
          const completedAssignments = JSON.parse(localStorage.getItem('completedAssignments') || '{}');

          Object.values(assignments).forEach(assignment => {
            if (assignment.division === 'ALL' || assignment.division === userDivision) {
              const isCompleted = completedAssignments[assignment.id] === true;

              assignmentsCache.push({
                ...assignment,
                completed: isCompleted
              });
            }
          });

          // Sort: incomplete first, then by due date
          assignmentsCache.sort((a, b) => {
            if (a.completed !== b.completed) {
              return a.completed ? 1 : -1;
            }
            return new Date(a.dueDate) - new Date(b.dueDate);
          });
        }

        console.log('Assignments loaded:', assignmentsCache.length);

        // Always update the grid when cache is updated
        updateAssignmentsGrid();
        updateAssignmentsBadge();
      }).catch((error) => {
        console.error('Error fetching assignments:', error);
        updateAssignmentsGrid();
      });
    };

    updateAssignmentsCache();
    assignmentsRef.on('value', updateAssignmentsCache);

  } catch (error) {
    console.error('Error loading assignments:', error);
    updateAssignmentsGrid();
  }
}

function updateAssignmentsBadge() {
  const badge = document.getElementById('assignmentsBadge');
  if (!badge) return;

  const pendingCount = assignmentsCache.filter(a => !a.completed).length;

  if (pendingCount > 0) {
    badge.textContent = ''; // Only show as a dot
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
}

function filterAssignments(filter) {
  currentAssignmentFilter = filter;

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.classList.remove('active');
  });
  event.target.classList.add('active');

  updateAssignmentsGrid();
}

function updateAssignmentsGrid() {
  const grid = document.getElementById('assignmentsGrid');
  if (!grid) return;

  let filteredAssignments = assignmentsCache;

  if (currentAssignmentFilter === 'pending') {
    filteredAssignments = assignmentsCache.filter(a => !a.completed);
  } else if (currentAssignmentFilter === 'completed') {
    filteredAssignments = assignmentsCache.filter(a => a.completed);
  }

  if (filteredAssignments.length === 0) {
    grid.innerHTML = `
      <div class="notification-empty">
        <p>No ${currentAssignmentFilter === 'all' ? '' : currentAssignmentFilter} assignments found</p>
      </div>
    `;
    return;
  }

  let html = '';
  filteredAssignments.forEach(assignment => {
    const dueDate = new Date(assignment.dueDate);
    const dueDateStr = dueDate.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isOverdue = dueDate < today && !assignment.completed;

    let statusIcon = 'ph-clock';
    let accentColor = '#FF8C42'; // Orange for Pending

    if (assignment.completed) {
      statusIcon = 'ph-check-circle';
      accentColor = '#10B981'; // Green for Completed
      statusText = 'Completed';
      statusClass = 'completed';
    } else if (isOverdue) {
      statusIcon = 'ph-warning-circle';
      accentColor = '#EF4444'; // Red for Overdue
      statusText = 'Overdue';
    }

    html += `
      <div class="assignment-card-premium ${assignment.completed ? 'completed' : ''}" style="--accent-color: ${accentColor}">
        <div class="card-status-badge">
          <i class="ph ${statusIcon}"></i>
          <span>${statusText}</span>
        </div>
        
        <h4 class="card-title">${assignment.title}</h4>
        <p class="card-description">${assignment.description}</p>
        
        <div class="card-metadata">
          <div class="metadata-item">
            <i class="ph ph-calendar-blank"></i>
            <span>Due ${dueDateStr}</span>
          </div>
          <div class="metadata-item">
            <i class="ph ph-users"></i>
            <span>${assignment.division === 'ALL' ? 'All Divisions' : 'Div ' + assignment.division}</span>
          </div>
        </div>
        
        <div class="card-actions">
          ${assignment.pdfUrl ? `
            <button class="action-btn-premium secondary" onclick="viewAssignmentPDF('${assignment.pdfUrl}', '${assignment.title}')">
              <i class="ph ph-file-pdf"></i>
              View
            </button>
          ` : ''}
          ${!assignment.completed ? `
            <button class="action-btn-premium primary" onclick="markAssignmentComplete('${assignment.id}')">
              <i class="ph ph-check"></i>
              Complete
            </button>
          ` : `
            <button class="action-btn-premium tertiary" onclick="markAssignmentIncomplete('${assignment.id}')">
              <i class="ph ph-arrow-counter-clockwise"></i>
              Undo
            </button>
          `}
        </div>
      </div>
    `;
  });

  grid.innerHTML = html;
}

function viewAssignmentPDF(pdfUrl, title) {
  sessionStorage.setItem('pdfViewerUrl', pdfUrl);
  sessionStorage.setItem('pdfViewerName', title + '.pdf');
  window.open('pdf-viewer.html', '_blank');
}

function markAssignmentComplete(assignmentId) {
  const completedAssignments = JSON.parse(localStorage.getItem('completedAssignments') || '{}');
  completedAssignments[assignmentId] = true;
  localStorage.setItem('completedAssignments', JSON.stringify(completedAssignments));

  assignmentsCache = assignmentsCache.map(a =>
    a.id === assignmentId ? { ...a, completed: true } : a
  );

  updateAssignmentsGrid();
  updateAssignmentsBadge();
  showToast('Assignment marked as complete!', 'success');
}

function markAssignmentIncomplete(assignmentId) {
  const completedAssignments = JSON.parse(localStorage.getItem('completedAssignments') || '{}');
  delete completedAssignments[assignmentId];
  localStorage.setItem('completedAssignments', JSON.stringify(completedAssignments));

  assignmentsCache = assignmentsCache.map(a =>
    a.id === assignmentId ? { ...a, completed: false } : a
  );

  updateAssignmentsGrid();
  updateAssignmentsBadge();
  showToast('Assignment marked as incomplete', 'info');
}

window.filterAssignments = filterAssignments;
window.viewAssignmentPDF = viewAssignmentPDF;
window.markAssignmentComplete = markAssignmentComplete;
window.markAssignmentIncomplete = markAssignmentIncomplete;

// App Theme functionality
const appThemes = [
  {
    id: 'default',
    name: 'Default',
    colors: {
      primary: '#6C5CE7',
      yellow: '#FDCB6E',
      green: '#00B894',
      red: '#FF6B6B',
      blue: '#74B9FF'
    }
  },
  {
    id: 'ocean',
    name: 'Ocean Breeze',
    colors: {
      primary: '#0984e3',
      yellow: '#fdcb6e',
      green: '#00cec9',
      red: '#ff7675',
      blue: '#74b9ff'
    }
  },
  {
    id: 'sunset',
    name: 'Sunset Glow',
    colors: {
      primary: '#fd79a8',
      yellow: '#ffeaa7',
      green: '#55efc4',
      red: '#ff7675',
      blue: '#a29bfe'
    }
  },
  {
    id: 'forest',
    name: 'Forest Green',
    colors: {
      primary: '#00b894',
      yellow: '#fdcb6e',
      green: '#00b894',
      red: '#d63031',
      blue: '#0984e3'
    }
  },
  {
    id: 'royal',
    name: 'Royal Purple',
    colors: {
      primary: '#a29bfe',
      yellow: '#ffeaa7',
      green: '#55efc4',
      red: '#fd79a8',
      blue: '#74b9ff'
    }
  },
  {
    id: 'cherry',
    name: 'Cherry Blossom',
    colors: {
      primary: '#ff7675',
      yellow: '#ffeaa7',
      green: '#55efc4',
      red: '#ff7675',
      blue: '#fd79a8'
    }
  },
  {
    id: 'soft-modern',
    name: 'Soft Modern',
    colors: {
      primary: '#3B82F6',
      yellow: '#FCD34D',
      green: '#14B8A6',
      red: '#F87171',
      blue: '#60A5FA'
    }
  }
];

function applyAppTheme() {
  const savedTheme = localStorage.getItem('appTheme') || 'default';
  const theme = appThemes.find(t => t.id === savedTheme);

  // Remove any existing theme classes
  document.body.classList.remove('theme-soft-modern');

  if (theme) {
    const root = document.documentElement;
    root.style.setProperty('--primary-purple', theme.colors.primary);
    root.style.setProperty('--primary-yellow', theme.colors.yellow);
    root.style.setProperty('--primary-green', theme.colors.green);
    root.style.setProperty('--primary-red', theme.colors.red);
    root.style.setProperty('--primary-blue', theme.colors.blue);

    // Add special class for Soft Modern theme
    if (theme.id === 'soft-modern') {
      document.body.classList.add('theme-soft-modern');
    }
  }
}

// Initialize session before page content is visible
function initializeSession() {
  const savedSession = localStorage.getItem('userSession');

  if (savedSession) {
    // User is logged in - show home page immediately
    const welcomePage = document.getElementById('welcome-page');
    const homePage = document.getElementById('home-page');
    if (welcomePage) welcomePage.classList.remove('active');

    const hash = window.location.hash.substring(1);
    if (hash && hash !== 'login' && hash !== 'welcome' && hash !== 'auth' && hash !== 'verification-pending') {
      const targetPage = document.getElementById(hash + '-page');
      if (targetPage) {
        targetPage.classList.add('active');
      } else {
        homePage.classList.add('active');
      }
    } else {
      homePage.classList.add('active');
    }
    document.body.classList.add('initialized');
  } else {
    // No session — check Firebase for pending verification
    const deviceId = getDeviceId();
    database.ref('verifications/' + deviceId).once('value').then((snapshot) => {
      if (snapshot.exists() && (snapshot.val().status === 'pending' || snapshot.val().status === 'rejected')) {
        // Has a pending/rejected submission — show pending page immediately
        const data = snapshot.val();
        document.body.classList.add('initialized');
        const pendingPage = document.getElementById('verification-pending-page');
        if (pendingPage) pendingPage.classList.add('active');
        updatePendingPageUI(data);
        startVerificationListener();
      } else {
        // Show welcome page
        const welcomePage = document.getElementById('welcome-page');
        if (welcomePage) welcomePage.classList.add('active');
        document.body.classList.add('initialized');
      }
    }).catch(() => {
      const welcomePage = document.getElementById('welcome-page');
      if (welcomePage) welcomePage.classList.add('active');
      document.body.classList.add('initialized');
    });
  }
}

// Register Service Worker for offline functionality
async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/edutrack/service-worker.js', {
        scope: '/edutrack/'
      });

      console.log('[App] Service Worker registered successfully:', registration.scope);

      // Handle updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New service worker available
            console.log('[App] New Service Worker available');
            showToast('App update available! Refresh to update.', 'info');
          }
        });
      });

      // Cache user's division data for offline access
      const userData = localStorage.getItem('userSession');
      if (userData) {
        const user = JSON.parse(userData);
        // Request to cache division-specific data
        if (registration.active) {
          registration.active.postMessage({
            type: 'CACHE_URLS',
            urls: [
              `/edutrack/index.html`,
              `/edutrack/style.css`,
              `/edutrack/script.js`
            ]
          });
        }
      }

      return registration;
    } catch (error) {
      console.error('[App] Service Worker registration failed:', error);
    }
  } else {
    console.log('[App] Service Workers not supported');
  }
}

function updateMainProfilePicture() {
  const profilePhoto = localStorage.getItem('profilePhoto');
  const mainProfilePic = document.querySelector('.profile-pic');

  if (mainProfilePic && profilePhoto) {
    mainProfilePic.innerHTML = `<img src="${profilePhoto}" alt="Profile" style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit;">`;
  } else if (mainProfilePic) {
    mainProfilePic.innerHTML = '<i class="ph ph-user"></i>';
  }
}

// Theme toggling functions
function toggleTheme() {
  const body = document.body;
  const checkbox = document.querySelector('.theme-switch__checkbox');
  const isDarkMode = checkbox.checked;

  if (isDarkMode) {
    body.classList.add('dark-mode');
  } else {
    body.classList.remove('dark-mode');
  }

  // Save preference to localStorage
  localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  const isDarkMode = savedTheme === 'dark';

  if (isDarkMode) {
    document.body.classList.add('dark-mode');
  }

  // Update checkbox after a brief delay to ensure DOM is ready
  setTimeout(() => {
    const checkbox = document.querySelector('.theme-switch__checkbox');
    if (checkbox) {
      checkbox.checked = isDarkMode;
    }
  }, 100);
}

// Date and Time Utilities for Indian Standard Time (IST)
function getISTTime() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
  const istTime = new Date(utcTime + istOffset);
  return istTime;
}

function formatTime(date) {
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
}

function formatDate(date) {
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  return date.toLocaleDateString('en-IN', options);
}

function getDayName(date, short = false) {
  const options = { weekday: short ? 'short' : 'long' };
  return date.toLocaleDateString('en-IN', options);
}

function updateLiveClock() {
  const clockElement = document.getElementById('live-clock');
  if (clockElement) {
    const istTime = getISTTime();
    const timeString = formatTime(istTime);
    const dateString = formatDate(istTime);
    const dayName = getDayName(istTime);

    clockElement.innerHTML = `
      <div class="clock-time">${timeString}</div>
      <div class="clock-date">${dayName}, ${dateString}</div>
    `;
  }
}

let selectedScheduleDay = null;

function updateWeekCalendar() {
  const weekSelector = document.querySelector('.week-selector');
  if (!weekSelector) return;

  const istTime = getISTTime();
  const currentDay = istTime.getDay();
  const currentDate = istTime.getDate();
  const currentMonth = istTime.getMonth();
  const currentYear = istTime.getFullYear();

  const monday = new Date(istTime);
  const daysSinceMonday = currentDay === 0 ? 6 : currentDay - 1;
  monday.setDate(currentDate - daysSinceMonday);

  weekSelector.innerHTML = '';

  const dayKeys = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  for (let i = 0; i < 6; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);

    const isToday = day.getDate() === currentDate &&
      day.getMonth() === currentMonth &&
      day.getFullYear() === currentYear;
    const dayName = getDayName(day, true);
    const dayNumber = day.getDate();
    const dayKey = dayKeys[i];

    const dayItem = document.createElement('div');
    dayItem.className = `day-item ${isToday ? 'active' : ''}`;
    dayItem.setAttribute('data-day', dayKey);
    dayItem.setAttribute('data-date', day.toISOString().split('T')[0]); // Store actual date
    dayItem.innerHTML = `
      <span class="day-label">${dayName}</span>
      <span class="day-number">${dayNumber}</span>
    `;

    dayItem.addEventListener('click', function () {
      document.querySelectorAll('.day-item').forEach(item => {
        item.classList.remove('selected');
      });
      this.classList.add('selected');
      selectedScheduleDay = dayKey;
      const actualDate = this.getAttribute('data-date');
      loadTimelineSchedule(dayKey, actualDate);
    });

    weekSelector.appendChild(dayItem);
  }
}

function calculateTimeUntilClass(classHour, classMinute) {
  const istTime = getISTTime();
  const classTime = new Date(istTime);
  classTime.setHours(classHour, classMinute, 0, 0);

  if (classTime < istTime) {
    classTime.setDate(classTime.getDate() + 1);
  }

  const timeDiff = classTime - istTime;
  const minutes = Math.floor(timeDiff / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  return `${remainingMinutes} Minutes`;
}

async function updateNextClassCountdown() {
  const nextClassCard = document.querySelector('.next-class-card h2');
  const classTimeElement = document.querySelector('.class-time');
  const teacherNameElement = document.querySelector('.next-class-card .teacher-name');
  const classCountElement = document.querySelector('.class-count');
  const classLabelElement = document.querySelector('.class-label');

  if (!nextClassCard || !classTimeElement) return;

  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData || !userData.division) {
    nextClassCard.innerHTML = `No Class<br />Scheduled`;
    classTimeElement.textContent = '--:--';
    if (teacherNameElement) teacherNameElement.textContent = 'Login to view schedule';
    if (classCountElement) classCountElement.textContent = '0/0';
    return;
  }

  const division = userData.division;
  const istTime = getISTTime();
  const currentDay = istTime.getDay();

  const dayKeys = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const dayKey = dayKeys[currentDay];

  if (dayKey === 'SUN') {
    nextClassCard.innerHTML = `No Class<br />Today`;
    classTimeElement.textContent = '--:--';
    if (teacherNameElement) teacherNameElement.textContent = 'Enjoy your Sunday!';
    if (classCountElement) classCountElement.textContent = '0/0';
    return;
  }

  try {
    const schedulesRef = database.ref(`divisions/${division}/schedules/${dayKey}`);
    const subjectsRef = database.ref(`divisions/${division}/subjects`);

    const [scheduleSnapshot, subjectsSnapshot] = await Promise.all([
      schedulesRef.once('value'),
      subjectsRef.once('value')
    ]);

    if (!scheduleSnapshot.exists()) {
      nextClassCard.innerHTML = `No Class<br />Scheduled`;
      classTimeElement.textContent = '--:--';
      if (teacherNameElement) teacherNameElement.textContent = 'No schedule available';
      if (classCountElement) classCountElement.textContent = '0/0';
      return;
    }

    const schedules = scheduleSnapshot.val();
    const subjects = subjectsSnapshot.exists() ? subjectsSnapshot.val() : {};

    const parseTimeToMinutes = (timeStr) => {
      const time = timeStr.split('-')[0].trim();
      const [timePart, period] = time.split(' ');
      let [hours, minutes] = timePart.split(':').map(Number);
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    const parseEndTimeToMinutes = (timeStr) => {
      const time = timeStr.split('-')[1]?.trim();
      if (!time) return parseTimeToMinutes(timeStr);
      const [timePart, period] = time.split(' ');
      let [hours, minutes] = timePart.split(':').map(Number);
      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    const currentMinutes = istTime.getHours() * 60 + istTime.getMinutes();
    const schedulesArray = Object.values(schedules)
      .filter(s => s.type !== 'lunch')
      .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

    const totalLectures = schedulesArray.length;
    let completedLectures = 0;

    for (const classItem of schedulesArray) {
      const classEndMinutes = parseEndTimeToMinutes(classItem.time);
      if (classEndMinutes <= currentMinutes) {
        completedLectures++;
      }
    }

    if (classCountElement) {
      classCountElement.textContent = `${completedLectures}/${totalLectures}`;
    }
    if (classLabelElement) {
      classLabelElement.innerHTML = 'Lectures<br />Completed';
    }

    let nextClass = null;
    for (const classItem of schedulesArray) {
      const classStartMinutes = parseTimeToMinutes(classItem.time);
      if (classStartMinutes > currentMinutes) {
        nextClass = classItem;
        break;
      }
    }

    if (nextClass) {
      const subject = subjects[nextClass.subjectId] || { name: 'Unknown Subject', teacher: 'Unknown Teacher' };
      const startTime = nextClass.time.split('-')[0].trim();
      const [timePart, period] = startTime.split(' ');
      const [hours, minutes] = timePart.split(':').map(Number);

      let hours24 = hours;
      if (period === 'PM' && hours !== 12) hours24 += 12;
      if (period === 'AM' && hours === 12) hours24 = 0;

      const countdown = calculateTimeUntilClass(hours24, minutes);

      nextClassCard.innerHTML = `${subject.name} In<br />${countdown}`;
      classTimeElement.textContent = startTime;
      if (teacherNameElement) teacherNameElement.textContent = subject.teacher;
    } else {
      nextClassCard.innerHTML = `All Classes<br />Completed`;
      classTimeElement.textContent = '';
      if (teacherNameElement) teacherNameElement.textContent = 'Great job today!';
    }
  } catch (error) {
    console.error('Error fetching next class:', error);
    nextClassCard.innerHTML = `Error Loading<br />Schedule`;
    classTimeElement.textContent = '--:--';
    if (teacherNameElement) teacherNameElement.textContent = 'Please try again';
    if (classCountElement) classCountElement.textContent = '0/0';
  }
}

function initDateTime() {
  // Only update clock and calendar on initial load (no Firebase calls)
  updateLiveClock();
  updateWeekCalendar();

  // Set up clock update interval
  setInterval(() => {
    updateLiveClock();
  }, 1000);

  // Set up calendar update interval
  setInterval(updateWeekCalendar, 60000);

  // Note: updateNextClassCountdown will be called lazily when home page is visible
}

async function checkIfHoliday(dayKey, dateOverride = null) {
  try {
    // Use provided date or calculate from week selector
    let targetDate;

    if (dateOverride) {
      targetDate = new Date(dateOverride);
    } else {
      const istTime = getISTTime();
      const currentDay = istTime.getDay();
      const currentDate = istTime.getDate();
      const currentMonth = istTime.getMonth();
      const currentYear = istTime.getFullYear();

      // Map day keys to day numbers (0 = Sunday, 1 = Monday, etc.)
      const dayKeyToNumber = {
        'MON': 1, 'TUE': 2, 'WED': 3, 'THU': 4, 'FRI': 5, 'SAT': 6
      };

      const targetDayNumber = dayKeyToNumber[dayKey];

      // Calculate Monday of current week
      const monday = new Date(istTime);
      const daysSinceMonday = currentDay === 0 ? 6 : currentDay - 1;
      monday.setDate(currentDate - daysSinceMonday);

      // Calculate target date based on Monday
      const daysFromMonday = targetDayNumber - 1; // MON=1, so MON is 0 days from Monday
      targetDate = new Date(monday);
      targetDate.setDate(monday.getDate() + daysFromMonday);
    }

    // Normalize to midnight for proper comparison
    targetDate.setHours(0, 0, 0, 0);

    // Check Firebase for holidays
    const holidaysRef = database.ref('holidays');
    const snapshot = await holidaysRef.once('value');

    if (snapshot.exists()) {
      const holidays = snapshot.val();
      for (const holidayId in holidays) {
        const holiday = holidays[holidayId];
        const startDate = new Date(holiday.startDate);
        const endDate = new Date(holiday.endDate);

        // Normalize dates to midnight for accurate comparison
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(0, 0, 0, 0);

        // Check if target date falls within holiday range (inclusive)
        if (targetDate >= startDate && targetDate <= endDate) {
          return holiday;
        }
      }
    }

    return null;
  } catch (error) {
    console.error('Error checking holidays:', error);
    return null;
  }
}

function checkCollegeEndedShownToday() {
  const today = new Date().toDateString();
  const lastShown = localStorage.getItem('collegeEndedModalDate');
  return lastShown === today;
}

function markCollegeEndedShownToday() {
  const today = new Date().toDateString();
  localStorage.setItem('collegeEndedModalDate', today);
}

function updateActiveLecture() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Helper function to parse time string to minutes
  const parseTimeToMinutes = (timeStr) => {
    const [timePart, period] = timeStr.trim().split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);

    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  // Remove active-now class from all cards
  document.querySelectorAll('.timeline-card').forEach(card => {
    card.classList.remove('active-now');
  });

  // Find and highlight the active lecture, update tick marks
  let activeCard = null;
  let lastLectureEndTime = 0;
  let lastLectureEndTimeStr = '';

  document.querySelectorAll('.timeline-card[data-time-range]').forEach(card => {
    const timeRange = card.getAttribute('data-time-range');
    if (!timeRange) return;

    const [startTime, endTime] = timeRange.split('-').map(t => t.trim());
    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    // Track the last lecture end time
    if (endMinutes > lastLectureEndTime) {
      lastLectureEndTime = endMinutes;
      lastLectureEndTimeStr = endTime;
    }

    // Update tick mark based on completion (past days all completed, today based on time, future none)
    const tickMark = card.querySelector('.timeline-check');
    if (tickMark) {
      // Get the selected date from the day selector
      const selectedDayElement = document.querySelector(`.day-item[data-day="${selectedScheduleDay}"]`);
      const selectedDate = selectedDayElement ? selectedDayElement.getAttribute('data-date') : null;

      if (selectedDate) {
        const today = getISTTime();
        const todayDateStr = today.toISOString().split('T')[0];
        const selectedDateObj = new Date(selectedDate);
        const todayDateObj = new Date(todayDateStr);

        // Normalize dates to midnight for comparison
        selectedDateObj.setHours(0, 0, 0, 0);
        todayDateObj.setHours(0, 0, 0, 0);

        if (selectedDateObj < todayDateObj) {
          // Past day - show all as completed
          tickMark.classList.add('completed');
        } else if (selectedDateObj.getTime() === todayDateObj.getTime()) {
          // Today - show based on current time
          if (currentMinutes >= endMinutes) {
            tickMark.classList.add('completed');
          } else {
            tickMark.classList.remove('completed');
          }
        } else {
          // Future day - don't show tick marks
          tickMark.classList.remove('completed');
        }
      }
    }

    if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
      card.classList.add('active-now');
      activeCard = card;
    }
  });

  // Check if college day has ended and modal hasn't been shown today
  if (lastLectureEndTime > 0 && currentMinutes >= lastLectureEndTime && !checkCollegeEndedShownToday()) {
    showCollegeEndedModal(lastLectureEndTimeStr);
    markCollegeEndedShownToday();
  }

  // Scroll to active card if it exists and is not in viewport
  if (activeCard) {
    const cardRect = activeCard.getBoundingClientRect();
    const isInViewport = (
      cardRect.top >= 0 &&
      cardRect.bottom <= window.innerHeight
    );

    if (!isInViewport) {
      activeCard.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }
}

function showCollegeEndedModal(endTime) {
  const modal = document.getElementById('collegeEndedModal');
  const timeElement = document.getElementById('collegeEndedTime');

  if (modal && timeElement) {
    timeElement.textContent = `Ended at ${endTime}`;
    modal.classList.add('active');
  }
}

function closeCollegeEndedModal() {
  const modal = document.getElementById('collegeEndedModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

async function loadStudyMaterials() {
  try {
    const userSession = JSON.parse(localStorage.getItem('userSession'));
    if (!userSession || !userSession.division) {
      console.log('No user session found for study materials');
      updateSubjectMaterialsGrid();
      return;
    }

    // Only attach listeners once
    if (studyMaterialsListenerInitialized) {
      return;
    }
    studyMaterialsListenerInitialized = true;

    const userDivision = userSession.division;

    // Listen to both division-specific and ALL division materials
    const materialsRef = database.ref(`divisions/${userDivision}/studyMaterials`);
    const allMaterialsRef = database.ref('divisions/ALL/studyMaterials');

    const updateMaterialsCache = () => {
      Promise.all([
        materialsRef.once('value'),
        allMaterialsRef.once('value')
      ]).then(([divisionSnapshot, allSnapshot]) => {
        studyMaterialsCache = [];

        // Add division-specific materials
        if (divisionSnapshot.exists()) {
          const materials = divisionSnapshot.val();
          Object.values(materials).forEach(material => {
            studyMaterialsCache.push({
              ...material,
              division: userDivision,
              subject: material.subjectName || material.subject
            });
          });
        }

        // Add ALL division materials
        if (allSnapshot.exists()) {
          const allMaterials = allSnapshot.val();
          Object.values(allMaterials).forEach(material => {
            studyMaterialsCache.push({
              ...material,
              division: 'ALL',
              subject: material.subjectName || material.subject
            });
          });
        }

        console.log('Study materials loaded:', studyMaterialsCache.length);

        // Update subject materials grid if on that page
        const subjectsPage = document.getElementById('study-materials-subjects-page');
        if (subjectsPage && subjectsPage.classList.contains('active')) {
          updateSubjectMaterialsGrid();
        }
      });
    };

    // Initial load
    updateMaterialsCache();

    // Set up listeners for real-time updates
    materialsRef.on('value', updateMaterialsCache);
    allMaterialsRef.on('value', updateMaterialsCache);

  } catch (error) {
    console.error('Error loading study materials:', error);
    updateSubjectMaterialsGrid();
  }
}

function getMaterialIcon(type) {
  switch (type) {
    case 'pdf':
      return '<i class="ph ph-file-pdf"></i>';
    case 'doc':
    case 'docx':
      return '<i class="ph ph-file-doc"></i>';
    case 'ppt':
    case 'pptx':
      return '<i class="ph ph-file-presentation"></i>';
    case 'zip':
    case 'rar':
      return '<i class="ph ph-file-zip"></i>';
    case 'image':
      return '<i class="ph ph-image"></i>';
    case 'video':
      return '<i class="ph ph-play-circle"></i>';
    default:
      return '<i class="ph ph-file-text"></i>';
  }
}


function getSubjectIcon(subjectName) {
  const name = subjectName.toLowerCase();
  if (name.includes('math')) return 'ph-chalkboard-teacher';
  if (name.includes('physic')) return 'ph-atom';
  if (name.includes('chemist')) return 'ph-flask';
  if (name.includes('program') || name.includes('code') || name.includes('java') || name.includes('python') || name.includes('web')) return 'ph-code';
  if (name.includes('english') || name.includes('communication') || name.includes('soft skill')) return 'ph-chats-teardrop';
  if (name.includes('graphic') || name.includes('design') || name.includes('draw')) return 'ph-pencil-circle';
  if (name.includes('biology') || name.includes('science')) return 'ph-dna';
  if (name.includes('lunch') || name.includes('break')) return 'ph-coffee';
  if (name.includes('lecture') || name.includes('class')) return 'ph-lecturer';
  if (name === 'off' || name.includes('off')) return 'ph-prohibit';
  return 'ph-book-open';
}

async function loadTimelineSchedule(dayKey, actualDate = null) {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData || !userData.division) return;

  const division = userData.division;

  // Initialize week calendar first
  updateWeekCalendar();

  // If no day specified, use current day
  if (!dayKey) {
    const today = new Date().getDay();
    dayKey = today === 1 ? 'MON' : today === 2 ? 'TUE' : today === 3 ? 'WED' :
      today === 4 ? 'THU' : today === 5 ? 'FRI' : today === 6 ? 'SAT' : 'MON';
  }

  selectedScheduleDay = dayKey;

  // Check if selected day is a holiday using actual date
  const isHoliday = await checkIfHoliday(dayKey, actualDate);
  if (isHoliday) {
    const timeline = document.querySelector('.timeline');
    if (timeline) {
      timeline.innerHTML = `
        <div style="text-align: center; padding: 40px;">
          <div style="font-size: 80px; margin-bottom: 20px;">🎉</div>
          <h3 style="font-size: 28px; font-weight: 700; margin-bottom: 10px; color: var(--primary-green);">Holiday - ${isHoliday.name}</h3>
          <p style="font-size: 16px; color: var(--text-secondary);">No classes scheduled for this day. Enjoy your holiday!</p>
        </div>
        <button class="btn-timeline" onclick="goToPage('home')">← Back to Home</button>
      `;

      // Update selected day indicator
      document.querySelectorAll('.day-item').forEach(item => {
        if (item.getAttribute('data-day') === dayKey) {
          item.classList.add('selected');
        }
      });
    }
    return;
  }

  const timeline = document.querySelector('.timeline');
  if (!timeline) return;

  // Listen for real-time updates from Firebase - use admin panel's data structure
  const schedulesRef = database.ref(`divisions/${division}/schedules/${dayKey}`);
  const subjectsRef = database.ref(`divisions/${division}/subjects`);

  schedulesRef.on('value', async (scheduleSnapshot) => {
    if (!scheduleSnapshot.exists()) {
      timeline.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-primary);">
          <h3>No schedule available</h3>
          <p>Your schedule for ${dayKey} - Division ${division} will appear here once configured by admin.</p>
        </div>
        <button class="btn-timeline" onclick="goToPage('home')">← Back to Home</button>
      `;

      // Update selected day indicator
      document.querySelectorAll('.day-item').forEach(item => {
        if (item.getAttribute('data-day') === dayKey) {
          item.classList.add('selected');
        }
      });
      return;
    }

    // Get subjects data
    const subjectsSnapshot = await subjectsRef.once('value');
    const subjects = subjectsSnapshot.exists() ? subjectsSnapshot.val() : {};

    const schedules = scheduleSnapshot.val();

    // Function to convert 12-hour time to minutes for proper sorting
    const timeToMinutes = (timeStr) => {
      const time = timeStr.split('-')[0].trim(); // Get start time
      const [timePart, period] = time.split(' ');
      let [hours, minutes] = timePart.split(':').map(Number);

      if (period === 'PM' && hours !== 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;

      return hours * 60 + minutes;
    };

    const schedulesArray = Object.values(schedules).sort((a, b) =>
      timeToMinutes(a.time) - timeToMinutes(b.time)
    );

    timeline.innerHTML = '';

    schedulesArray.forEach((classItem, index) => {
      const startTime = classItem.time.split('-')[0];
      const subject = subjects[classItem.subjectId] || { name: 'Unknown', teacher: 'Unknown' };

      const timelineItem = document.createElement('div');
      timelineItem.className = 'timeline-item';

      const cardClass = classItem.type === 'green' ? 'green' :
        classItem.type === 'red' ? 'lunch-break' : '';

      // Check if lecture has ended (only for today's schedule)
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const endTime = classItem.time.split('-')[1].trim();
      const [endTimePart, endPeriod] = endTime.split(' ');
      let [endHours, endMinutes] = endTimePart.split(':').map(Number);

      if (endPeriod === 'PM' && endHours !== 12) endHours += 12;
      if (endPeriod === 'AM' && endHours === 12) endHours = 0;

      const endTimeMinutes = endHours * 60 + endMinutes;

      // Mark as completed based on date (past days show all completed, today shows based on time, future shows none)
      const today = getISTTime();

      // Get the actual date being viewed from the day selector
      const selectedDayElement = document.querySelector(`.day-item[data-day="${dayKey}"]`);
      const selectedDate = selectedDayElement ? selectedDayElement.getAttribute('data-date') : null;

      // Check if selected date is today, past, or future
      const todayDateStr = today.toISOString().split('T')[0];
      const selectedDateObj = new Date(selectedDate);
      const todayDateObj = new Date(todayDateStr);

      // Normalize dates to midnight for comparison
      selectedDateObj.setHours(0, 0, 0, 0);
      todayDateObj.setHours(0, 0, 0, 0);

      let isCompleted = false;
      if (selectedDateObj < todayDateObj) {
        // Past day - show all as completed
        isCompleted = true;
      } else if (selectedDateObj.getTime() === todayDateObj.getTime()) {
        // Today - show based on current time
        isCompleted = currentMinutes >= endTimeMinutes;
      }
      // Future day - isCompleted remains false

      const subjectIcon = getSubjectIcon(subject.name);

      timelineItem.innerHTML = `
        <div class="time-label">${startTime}</div>
        <div class="timeline-card ${cardClass}" data-time-range="${classItem.time}">
          <div class="timeline-card-header">
            <div class="timeline-icon-box">
              <i class="ph ${subjectIcon}"></i>
            </div>
            <div class="timeline-check ${isCompleted ? 'completed' : ''}">
              ${isCompleted ? '✓' : ''}
            </div>
          </div>
          <div class="timeline-card-body">
            <h4>${subject.name}</h4>
            <p class="teacher-name">${subject.teacher}</p>
            <div style="margin-top: 12px; font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.6);">
              <i class="ph ph-clock" style="margin-right: 4px;"></i>${classItem.time}
            </div>
          </div>
        </div>
      `;

      timeline.appendChild(timelineItem);

      if (index < schedulesArray.length - 1) {
        const spacer = document.createElement('div');
        spacer.className = 'timeline-item';
        spacer.innerHTML = '<div class="time-label"></div><div class="timeline-spacer"></div>';
        timeline.appendChild(spacer);
      }
    });

    // Start tracking active lecture
    updateActiveLecture();
    if (window.activeLectureInterval) {
      clearInterval(window.activeLectureInterval);
    }
    window.activeLectureInterval = setInterval(updateActiveLecture, 30000); // Update every 30 seconds


    // Update selected day indicator
    document.querySelectorAll('.day-item').forEach(item => {
      if (item.getAttribute('data-day') === dayKey) {
        item.classList.add('selected');
      }
    });
  });
}

let currentMasterDay = 'MON';
let currentMasterDivision = null;

function handleMasterDayChange(dayKey) {
  const divisionScheduleView = document.getElementById('divisionScheduleView');

  if (divisionScheduleView && divisionScheduleView.style.display !== 'none' && currentMasterDivision) {
    // Don't add to history when just switching days in division view
    showDivisionSchedule(currentMasterDivision, dayKey, false);
  } else {
    // Don't add to history when just switching days in grid view
    loadMasterDivisionCards(dayKey, false);
  }
}

function loadMasterDivisionCards(dayKey = 'MON', addToHistory = true) {
  currentMasterDivision = null;
  const DIVISIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q'];
  const divisionsGrid = document.getElementById('divisionsGrid');
  const divisionScheduleView = document.getElementById('divisionScheduleView');
  const masterBackBtn = document.getElementById('masterBackBtn');
  const masterMainTitle = document.getElementById('masterMainTitle');
  const masterSubtitle = document.getElementById('masterSubtitle');

  if (!divisionsGrid) return;

  currentMasterDay = dayKey;

  document.querySelectorAll('.master-day-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-day') === dayKey) {
      btn.classList.add('active');
    }
  });

  divisionsGrid.style.display = 'grid';
  divisionScheduleView.style.display = 'none';

  masterBackBtn.onclick = () => goToPage('timeline');
  masterMainTitle.textContent = 'All Division Schedules';
  masterSubtitle.textContent = `Click a division to view ${getDayFullName(dayKey)} schedule`;

  let cardsHTML = '';
  DIVISIONS.forEach((division, index) => {
    cardsHTML += `
      <div class="division-card-item" onclick="showDivisionSchedule('${division}', '${dayKey}')">
        <div class="division-card-letter">${division}</div>
        <div class="division-card-label">Division ${division}</div>
        <div class="division-card-day">${getDayFullName(dayKey)}</div>
      </div>
    `;
  });

  divisionsGrid.innerHTML = cardsHTML;

  // Add to browser history for back button support
  if (addToHistory) {
    history.pushState({
      page: 'master-timetable',
      view: 'grid',
      day: dayKey
    }, '', `#master-timetable`);
  }
}

function getDayFullName(dayKey) {
  const dayNames = {
    'MON': 'Monday',
    'TUE': 'Tuesday',
    'WED': 'Wednesday',
    'THU': 'Thursday',
    'FRI': 'Friday',
    'SAT': 'Saturday'
  };
  return dayNames[dayKey] || dayKey;
}

async function showDivisionSchedule(division, dayKey, addToHistory = true) {
  const divisionsGrid = document.getElementById('divisionsGrid');
  const divisionScheduleView = document.getElementById('divisionScheduleView');
  const masterBackBtn = document.getElementById('masterBackBtn');
  const masterMainTitle = document.getElementById('masterMainTitle');
  const masterSubtitle = document.getElementById('masterSubtitle');

  if (!divisionScheduleView) return;

  currentMasterDivision = division;
  currentMasterDay = dayKey;

  document.querySelectorAll('.master-day-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-day') === dayKey) {
      btn.classList.add('active');
    }
  });

  divisionsGrid.style.display = 'none';
  divisionScheduleView.style.display = 'block';

  masterBackBtn.onclick = () => {
    // Use browser back to properly handle history
    history.back();
  };
  masterMainTitle.textContent = `Division ${division}`;
  masterSubtitle.textContent = `${getDayFullName(dayKey)} Schedule - View Only`;

  divisionScheduleView.innerHTML = '<div style="text-align: center; padding: 40px;"><h3>Loading schedule...</h3></div>';

  // Add to browser history for back button support
  if (addToHistory) {
    history.pushState({
      page: 'master-timetable',
      view: 'division',
      division: division,
      day: dayKey
    }, '', `#master-timetable`);
  }

  const timeToMinutes = (timeStr) => {
    const time = timeStr.split('-')[0].trim();
    const [timePart, period] = time.split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);

    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  try {
    const schedulesRef = database.ref(`divisions/${division}/schedules/${dayKey}`);
    const subjectsRef = database.ref(`divisions/${division}/subjects`);

    const [scheduleSnapshot, subjectsSnapshot] = await Promise.all([
      schedulesRef.once('value'),
      subjectsRef.once('value')
    ]);

    const subjects = subjectsSnapshot.exists() ? subjectsSnapshot.val() : {};

    let scheduleHTML = '';

    if (scheduleSnapshot.exists()) {
      const schedules = scheduleSnapshot.val();
      const schedulesArray = Object.values(schedules).sort((a, b) =>
        timeToMinutes(a.time) - timeToMinutes(b.time)
      );

      for (const schedule of schedulesArray) {
        const subject = subjects[schedule.subjectId] || { name: 'Unknown', teacher: 'Unknown' };

        let colorClass = '';
        if (schedule.type === 'green') {
          colorClass = 'green';
        } else if (schedule.type === 'red') {
          colorClass = 'lunch-break';
        } else if (schedule.type === 'yellow') {
          colorClass = 'yellow';
        }

        scheduleHTML += `
          <div class="master-schedule-slot ${colorClass}">
            <div class="master-slot-time">${schedule.time}</div>
            <div class="master-slot-subject">${subject.name}</div>
            <div class="master-slot-teacher">👨‍🏫 ${subject.teacher}</div>
          </div>
        `;
      }
    } else {
      scheduleHTML = `
        <div class="division-empty-state">
          <p>No schedule available for Division ${division} on ${getDayFullName(dayKey)}</p>
        </div>
      `;
    }

    divisionScheduleView.innerHTML = scheduleHTML;
  } catch (error) {
    console.error(`Error loading schedule for division ${division}:`, error);
    divisionScheduleView.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--primary-red);"><h3>Error loading schedule</h3></div>';
  }
}

// Make functions globally accessible for onclick handlers
window.goToPage = goToPage;
window.showToast = showToast;
window.closeToast = closeToast;
window.showAlert = showAlert;
window.toggleDropdown = toggleDropdown;
window.selectOption = selectOption;
window.handleLogin = handleLogin;
window.handleAuthentication = handleAuthentication;
window.handleLogout = handleLogout;
window.confirmLogout = confirmLogout;
window.cancelLogout = cancelLogout;
window.toggleProfileMenu = toggleProfileMenu;
window.openAdminPanel = openAdminPanel;
window.openAboutPage = openAboutPage; // Added openAboutPage function
window.toggleTheme = toggleTheme;
window.updateActiveLecture = updateActiveLecture;
window.loadMasterDivisionCards = loadMasterDivisionCards;
window.showDivisionSchedule = showDivisionSchedule;
window.getDayFullName = getDayFullName;
window.handleMasterDayChange = handleMasterDayChange;
window.showCollegeEndedModal = showCollegeEndedModal;
window.closeCollegeEndedModal = closeCollegeEndedModal;
window.loadStudyMaterials = loadStudyMaterials; // Added loadStudyMaterials function
window.openSettingsPage = function () {
  // Get the base path from current URL (works for both local and GitHub Pages)
  const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
  const settingsUrl = basePath + 'settings.html';

  // Navigate in same window
  window.location.href = settingsUrl;
};



window.toggleChatHistory = toggleChatHistory;
window.loadChatHistory = loadChatHistory;
window.deleteChatHistory = deleteChatHistory;
window.cancelDeleteChat = cancelDeleteChat;
window.confirmDeleteChat = confirmDeleteChat;
window.startNewChat = startNewChat;
window.closeScheduleModal = closeScheduleModal;
window.clearZenAIChat = clearZenAIChat;

// Profile page functions
let isEditingProfile = false;

function openProfilePage() {
  // Close the dropdown
  const dropdown = document.getElementById('profileDropdown');
  if (dropdown) {
    dropdown.classList.remove('active');
  }

  // Navigate to profile page
  goToPage('profile');

  // Load profile data
  loadProfileData();
}

function loadProfileData() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  const profilePhoto = localStorage.getItem('profilePhoto');

  if (userData) {
    // Update display name
    const displayName = document.getElementById('profileDisplayName');
    if (displayName) {
      displayName.textContent = userData.studentName;
    }

    // Update edit name input
    const editName = document.getElementById('profileEditName');
    if (editName) {
      editName.value = userData.studentName;
    }

    // Update profile info
    const profileBranch = document.getElementById('profileBranch');
    const profileDivision = document.getElementById('profileDivision');
    const profileYear = document.getElementById('profileYear');

    if (profileBranch) profileBranch.textContent = userData.branch;
    if (profileDivision) profileDivision.textContent = userData.division;
    if (profileYear) profileYear.textContent = userData.year;

    // Update profile photo
    const photoElement = document.getElementById('profilePhoto');
    if (photoElement && profilePhoto) {
      photoElement.innerHTML = `<img src="${profilePhoto}" alt="Profile">`;
    } else if (photoElement) {
      photoElement.innerHTML = '<i class="ph ph-user"></i>';
    }
  }
}

function toggleEditMode() {
  isEditingProfile = !isEditingProfile;

  const displayName = document.getElementById('profileDisplayName');
  const editName = document.getElementById('profileEditName');
  const photoEditBtn = document.getElementById('photoEditBtn');
  const profileActions = document.getElementById('profileActions');
  const editIcon = document.getElementById('editIcon');

  if (isEditingProfile) {
    // Enter edit mode
    displayName.style.display = 'none';
    editName.style.display = 'block';
    photoEditBtn.style.display = 'flex';
    profileActions.style.display = 'flex';
    editIcon.className = 'ph ph-x';
  } else {
    // Exit edit mode
    displayName.style.display = 'block';
    editName.style.display = 'none';
    photoEditBtn.style.display = 'none';
    profileActions.style.display = 'none';
    editIcon.className = 'ph ph-pencil-simple';

    // Reload original data
    loadProfileData();
  }
}

function openPhotoSelector() {
  const photoInput = document.getElementById('photoInput');
  if (photoInput) {
    photoInput.click();
  }
}

function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  // Validate file type
  if (!file.type.startsWith('image/')) {
    showToast('Please select a valid image file', 'error');
    return;
  }

  // Validate file size (max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    showToast('Image size should be less than 5MB', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const photoElement = document.getElementById('profilePhoto');
    if (photoElement) {
      photoElement.innerHTML = `<img src="${e.target.result}" alt="Profile">`;
    }
  };
  reader.readAsDataURL(file);
}

function saveProfileChanges() {
  const editName = document.getElementById('profileEditName');
  const photoElement = document.getElementById('profilePhoto');

  if (!editName) return;

  const newName = editName.value.trim();

  // Validate name
  if (!newName) {
    showToast('Please enter your name', 'error');
    return;
  }

  // Get current user data
  const userData = JSON.parse(localStorage.getItem('userSession'));

  // Update name
  userData.studentName = newName;

  // Save to localStorage
  localStorage.setItem('userSession', JSON.stringify(userData));

  // Save photo if changed
  const imgElement = photoElement.querySelector('img');
  if (imgElement) {
    localStorage.setItem('profilePhoto', imgElement.src);
  }

  // Update display
  loadProfileData();

  // Update main profile picture on home page
  updateMainProfilePicture();

  // Exit edit mode
  toggleEditMode();

  showToast('Profile updated successfully!', 'success');
}

function cancelProfileEdit() {
  toggleEditMode();
}

window.openProfilePage = openProfilePage;
window.loadProfileData = loadProfileData;
window.toggleEditMode = toggleEditMode;
window.openPhotoSelector = openPhotoSelector;
window.handlePhotoUpload = handlePhotoUpload;
window.saveProfileChanges = saveProfileChanges;
window.cancelProfileEdit = cancelProfileEdit;
window.updateMainProfilePicture = updateMainProfilePicture;

// Notification functions
let noticesCache = [];
let shownNotices = new Set(JSON.parse(localStorage.getItem('shownNotices') || '[]'));

function toggleNotifications() {
  const dropdown = document.getElementById('notificationDropdown');
  const backdrop = document.getElementById('notificationBackdrop');
  const isOpen = dropdown.classList.contains('active');

  if (isOpen) {
    closeNotifications();
  } else {
    dropdown.classList.add('active');
    if (backdrop) {
      backdrop.classList.add('active');
    }

    // Add to history for Android back button support
    history.pushState({ notificationOpen: true }, '');
  }

  // Close profile dropdown if open
  const profileDropdown = document.getElementById('profileDropdown');
  if (profileDropdown) {
    profileDropdown.classList.remove('active');
  }
}

function closeNotifications() {
  const dropdown = document.getElementById('notificationDropdown');
  const backdrop = document.getElementById('notificationBackdrop');

  if (dropdown) {
    dropdown.classList.remove('active');
  }
  if (backdrop) {
    backdrop.classList.remove('active');
  }
}

async function checkAndDisplayNotices() {
  try {
    const notificationsRef = database.ref('notifications');

    // Use on for real-time updates
    notificationsRef.on('value', async (snapshot) => {
      if (snapshot.exists()) {
        const notifications = snapshot.val();
        const currentTime = Date.now();

        // Filter out expired notifications and delete them from Firebase
        const validNotifications = [];
        const deletionPromises = [];

        for (const notifId in notifications) {
          const notification = notifications[notifId];

          // Check if notification has expired (older than 7 days)
          if (notification.expiryTimestamp && notification.expiryTimestamp < currentTime) {
            // Delete expired notification from Firebase
            const deleteRef = database.ref(`notifications/${notifId}`);
            deletionPromises.push(deleteRef.remove());
          } else {
            validNotifications.push(notification);
          }
        }

        // Execute all deletions in parallel
        if (deletionPromises.length > 0) {
          await Promise.all(deletionPromises);
          console.log(`Deleted ${deletionPromises.length} expired notifications`);
        }

        // Sort valid notifications by timestamp (newest first)
        noticesCache = validNotifications.sort((a, b) => b.timestamp - a.timestamp);

        // Update notification badge (count all notifications)
        const unreadCount = noticesCache.length;
        const badge = document.getElementById('notificationBadge');
        if (badge) {
          if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.style.display = 'block';
          } else {
            badge.style.display = 'none';
          }
        }

        // Show popups for notices not yet shown (Holiday, Medium, Urgent)
        noticesCache.forEach(notice => {
          if (!shownNotices.has(notice.id)) {
            if (['urgent', 'holiday', 'medium'].includes(notice.priority)) {
              showNoticePopup(notice);
              shownNotices.add(notice.id);
            }
          }
        });

        // Save shown notices to localStorage
        localStorage.setItem('shownNotices', JSON.stringify(Array.from(shownNotices)));

        // Update notification list
        updateNotificationsList();
      } else {
        // No notifications in database
        noticesCache = [];
        const badge = document.getElementById('notificationBadge');
        if (badge) {
          badge.style.display = 'none';
        }
        updateNotificationsList();
      }
    });
  } catch (error) {
    console.error('Error checking notices:', error);
  }
}

function updateNotificationsList() {
  const notificationsList = document.getElementById('notificationsList');
  if (!notificationsList) return;

  // Show all notifications (urgent, holiday, and normal) in the bell dropdown
  if (noticesCache.length === 0) {
    notificationsList.innerHTML = `
      <div class="notification-empty">
        <p>No notifications</p>
      </div>
    `;
    return;
  }

  let html = '';
  noticesCache.forEach(notice => {
    const date = new Date(notice.timestamp);
    const dateStr = date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Get icon based on priority
    let icon = '📢'; // Normal
    if (notice.priority === 'urgent') {
      icon = '🚨';
    } else if (notice.priority === 'holiday') {
      icon = '🎉';
    }

    html += `
      <div class="notification-item" onclick="openNoticeDetail('${notice.id}')">
        <div class="notification-icon">${icon}</div>
        <div class="notification-content">
          <h5>${notice.title}</h5>
          <p>${notice.content.substring(0, 60)}${notice.content.length > 60 ? '...' : ''}</p>
          <span class="notification-time">${dateStr}</span>
        </div>
      </div>
    `;
  });

  notificationsList.innerHTML = html;
}

function showNoticePopup(notice) {
  const popup = document.getElementById('noticePopup');
  const container = document.getElementById('noticePopupContainer');
  const badge = document.getElementById('noticePopupBadge');
  const title = document.getElementById('noticePopupTitle');
  const content = document.getElementById('noticePopupContent');
  const attachmentDiv = document.getElementById('noticePopupAttachment');
  const btn = document.getElementById('noticePopupBtn');

  // Reset classes
  container.className = 'notice-popup';
  container.classList.add(notice.priority + '-popup');

  // Set content
  title.textContent = notice.title;
  content.textContent = notice.content;

  // Set header & button based on priority
  if (notice.priority === 'urgent') {
    badge.innerHTML = '<i class="ph-fill ph-warning-octagon"></i> Urgent Notice';
    btn.textContent = '✓ Got it!';
  } else if (notice.priority === 'holiday') {
    badge.innerHTML = '<i class="ph-fill ph-confetti"></i> Holiday Notice';
    btn.textContent = '🎉 Awesome!';
  } else {
    badge.innerHTML = '<i class="ph-fill ph-megaphone"></i> Notice';
    btn.textContent = '✓ Understood';
  }

  // Handle attachment
  if (notice.attachment) {
    attachmentDiv.innerHTML = `
      <a href="${notice.attachment.data}" download="${notice.attachment.name}" class="attachment-link">
        <i class="ph ph-file-arrow-down"></i> ${notice.attachment.name}
      </a>
    `;
    attachmentDiv.style.display = 'block';
  } else {
    attachmentDiv.style.display = 'none';
  }

  popup.classList.add('active');
}

function closeNoticePopup() {
  const popup = document.getElementById('noticePopup');
  popup.classList.remove('active');
}


function openNoticeDetail(noticeId) {
  const notice = noticesCache.find(n => n.id === noticeId);
  if (!notice) return;

  // Show popup
  showNoticePopup(notice);

  toggleNotifications(); // Close dropdown
}

function markAllNoticesAsRead() {
  const badge = document.getElementById('notificationBadge');
  if (badge) {
    badge.style.display = 'none';
  }
  showToast('All notifications marked as read', 'success');
}

window.toggleNotifications = toggleNotifications;
window.closeNotifications = closeNotifications;
window.closeNoticePopup = closeNoticePopup;
window.markAllNoticesAsRead = markAllNoticesAsRead;

// Study Materials functions
let studyMaterialsCache = [];
let studyMaterialsListenerInitialized = false;
let divisionSubjectsCache = [];
let subjectsListenerInitialized = false;

async function loadDivisionSubjects() {
  try {
    const userData = JSON.parse(localStorage.getItem('userSession'));
    if (!userData) {
      console.log('No user data found for subjects');
      updateSubjectMaterialsGrid();
      return;
    }

    // Only attach listeners once
    if (subjectsListenerInitialized) {
      return;
    }
    subjectsListenerInitialized = true;

    const userDivision = userData.division;

    // Listen to both division-specific and ALL division subjects
    const divisionSubjectsRef = database.ref(`divisions/${userDivision}/studySubjects`);
    const allSubjectsRef = database.ref('divisions/ALL/studySubjects');

    const updateSubjectsCache = () => {
      Promise.all([
        divisionSubjectsRef.once('value'),
        allSubjectsRef.once('value')
      ]).then(([divisionSnapshot, allSnapshot]) => {
        divisionSubjectsCache = [];

        // Add division-specific subjects
        if (divisionSnapshot.exists()) {
          const subjects = divisionSnapshot.val();
          divisionSubjectsCache.push(...Object.values(subjects));
        }

        // Add ALL division subjects
        if (allSnapshot.exists()) {
          const subjects = allSnapshot.val();
          divisionSubjectsCache.push(...Object.values(subjects));
        }

        console.log('Division subjects loaded:', divisionSubjectsCache.length);

        // Update subject materials grid if on that page
        const subjectsPage = document.getElementById('study-materials-subjects-page');
        if (subjectsPage && subjectsPage.classList.contains('active')) {
          updateSubjectMaterialsGrid();
        }
      });
    };

    // Initial load
    updateSubjectsCache();

    // Set up listeners for real-time updates
    divisionSubjectsRef.on('value', updateSubjectsCache);
    allSubjectsRef.on('value', updateSubjectsCache);

  } catch (error) {
    console.error('Error loading division subjects:', error);
    updateSubjectMaterialsGrid();
  }
}

async function loadStudyMaterials() {
  try {
    const userSession = JSON.parse(localStorage.getItem('userSession'));
    if (!userSession || !userSession.division) {
      console.log('No user session found for study materials');
      updateSubjectMaterialsGrid();
      return;
    }

    // Only attach listeners once
    if (studyMaterialsListenerInitialized) {
      return;
    }
    studyMaterialsListenerInitialized = true;

    const userDivision = userSession.division;

    // Listen to both division-specific and ALL division materials
    const materialsRef = database.ref(`divisions/${userDivision}/studyMaterials`);
    const allMaterialsRef = database.ref('divisions/ALL/studyMaterials');

    const updateMaterialsCache = () => {
      Promise.all([
        materialsRef.once('value'),
        allMaterialsRef.once('value')
      ]).then(([divisionSnapshot, allSnapshot]) => {
        studyMaterialsCache = [];

        // Add division-specific materials
        if (divisionSnapshot.exists()) {
          const materials = divisionSnapshot.val();
          Object.values(materials).forEach(material => {
            studyMaterialsCache.push({
              ...material,
              division: userDivision,
              subject: material.subjectName || material.subject
            });
          });
        }

        // Add ALL division materials
        if (allSnapshot.exists()) {
          const allMaterials = allSnapshot.val();
          Object.values(allMaterials).forEach(material => {
            studyMaterialsCache.push({
              ...material,
              division: 'ALL',
              subject: material.subjectName || material.subject
            });
          });
        }

        console.log('Study materials loaded:', studyMaterialsCache.length);

        // Update subject materials grid if on that page
        const subjectsPage = document.getElementById('study-materials-subjects-page');
        if (subjectsPage && subjectsPage.classList.contains('active')) {
          updateSubjectMaterialsGrid();
        }
      });
    };

    // Initial load
    updateMaterialsCache();

    // Set up listeners for real-time updates
    materialsRef.on('value', updateMaterialsCache);
    allMaterialsRef.on('value', updateMaterialsCache);

  } catch (error) {
    console.error('Error loading study materials:', error);
    updateSubjectMaterialsGrid();
  }
}

function createSubjectSlug(name) {
  return name.toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function updateSubjectMaterialsGrid() {
  const subjectsGrid = document.getElementById('subjectsMaterialsGrid');
  if (!subjectsGrid) return;

  // Build a Map keyed by subject slug
  const subjectMap = new Map();

  // Seed map with subjects from Firebase (division + ALL)
  divisionSubjectsCache.forEach(subject => {
    const slug = subject.id || createSubjectSlug(subject.name);
    if (!subjectMap.has(slug)) {
      subjectMap.set(slug, {
        name: subject.name,
        slug: slug,
        count: 0,
        materials: []
      });
    }
  });

  // Count materials for each subject
  const uncategorizedMaterials = [];
  studyMaterialsCache.forEach(material => {
    if (!material.subject) {
      uncategorizedMaterials.push(material);
      return;
    }

    const slug = createSubjectSlug(material.subject);
    if (subjectMap.has(slug)) {
      const entry = subjectMap.get(slug);
      entry.count++;
      entry.materials.push(material);
    } else {
      // Material has a subject but it doesn't exist in Firebase subjects
      // Add it to the map as an "unregistered" subject
      subjectMap.set(slug, {
        name: material.subject,
        slug: slug,
        count: 1,
        materials: [material]
      });
    }
  });

  // If nothing to show
  if (subjectMap.size === 0 && uncategorizedMaterials.length === 0) {
    subjectsGrid.innerHTML = `
      <div class="notification-empty">
        <p>No subjects or study materials available</p>
      </div>
    `;
    return;
  }

  // Generate subject cards
  let html = '';

  // Sort subjects by name
  const sortedSubjects = Array.from(subjectMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  sortedSubjects.forEach((subject, index) => {
    const subjectIcon = getSubjectIcon(subject.name);
    // Cycle through accent colors
    const colors = ['#7C3AED', '#FF8C42', '#10B981', '#3B82F6', '#F59E0B'];
    const accentColor = colors[index % colors.length];

    html += `
      <div class="subject-material-card" onclick="viewSubjectMaterials('${subject.name}')" style="--accent-color: ${accentColor}">
        <div class="subject-card-icon">
          <i class="ph ${subjectIcon}"></i>
        </div>
        <div class="subject-card-info">
          <h4 class="subject-card-name">${subject.name}</h4>
          <p class="subject-card-count">${subject.count} Material${subject.count !== 1 ? 's' : ''}</p>
        </div>
        <div class="subject-card-arrow">
          <i class="ph ph-caret-right"></i>
        </div>
      </div>
    `;
  });

  // Add uncategorized card if there are any
  if (uncategorizedMaterials.length > 0) {
    html += `
      <div class="subject-material-card" onclick="viewUncategorizedMaterials()" style="--accent-color: #EF4444">
        <div class="subject-card-icon">
          <i class="ph ph-folder-notch-open"></i>
        </div>
        <div class="subject-card-info">
          <h4 class="subject-card-name">Uncategorized</h4>
          <p class="subject-card-count">${uncategorizedMaterials.length} Material${uncategorizedMaterials.length !== 1 ? 's' : ''}</p>
        </div>
        <div class="subject-card-arrow">
          <i class="ph ph-caret-right"></i>
        </div>
      </div>
    `;
  }

  subjectsGrid.innerHTML = html;
}

// Store current subject for re-rendering when navigating back
let currentViewingSubject = null;

function viewSubjectMaterials(subjectName) {
  console.log('Opening materials for subject:', subjectName);

  // Set title immediately before navigation
  const titleElement = document.getElementById('subjectMaterialsTitle');
  if (titleElement) {
    titleElement.textContent = subjectName;
  }

  // Filter materials for this subject
  const subjectMaterials = studyMaterialsCache.filter(m => {
    const materialSubject = m.subject || m.subjectName || '';
    return materialSubject.toLowerCase() === subjectName.toLowerCase();
  });

  console.log('Filtered materials for', subjectName, ':', subjectMaterials.length);

  // Build HTML for all materials
  let html = '';
  if (subjectMaterials.length === 0) {
    html = `
      <div class="notification-empty">
        <p>No materials available for this subject yet</p>
      </div>
    `;
  } else {
    subjectMaterials.forEach(material => {
      const date = new Date(material.timestamp);
      const dateStr = date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short'
      });

      const fileExt = material.fileName.split('.').pop().toLowerCase();
      let fileIcon = 'ph-file';
      if (['pdf'].includes(fileExt)) fileIcon = 'ph-file-pdf';
      else if (['doc', 'docx'].includes(fileExt)) fileIcon = 'ph-file-doc';
      else if (['ppt', 'pptx'].includes(fileExt)) fileIcon = 'ph-file-ppt';
      else if (['jpg', 'jpeg', 'png'].includes(fileExt)) fileIcon = 'ph-image';

      html += `
        <div class="material-detail-card study-material-view" data-file-url="${material.fileUrl}" data-file-name="${material.fileName}">
          <div class="material-type-icon">
            <i class="ph ${fileIcon}"></i>
          </div>
          <div class="material-info">
            <h5 class="material-title">${material.title}</h5>
            <div class="material-meta">
              <span class="meta-tag"><i class="ph ph-calendar-blank"></i> ${dateStr}</span>
              <span class="meta-tag"><i class="ph ph-users"></i> Div ${material.division}</span>
            </div>
          </div>
          <div class="material-action-icon">
            <i class="ph ph-eye"></i>
          </div>
        </div>
      `;
    });
  }

  // Set the HTML immediately
  const materialsGrid = document.getElementById('subjectMaterialsDetailGrid');
  if (materialsGrid) {
    materialsGrid.innerHTML = html;
  }

  // Navigate to the page
  goToPage('subject-materials-detail');
}

function viewUncategorizedMaterials() {
  const uncategorizedMaterials = studyMaterialsCache.filter(m => !m.subject);

  // Set title immediately
  const titleElement = document.getElementById('subjectMaterialsTitle');
  if (titleElement) {
    titleElement.textContent = 'Uncategorized Materials';
  }

  // Build HTML
  let html = '';
  if (uncategorizedMaterials.length === 0) {
    html = `
      <div class="notification-empty">
        <p>No uncategorized materials</p>
      </div>
    `;
  } else {
    uncategorizedMaterials.forEach(material => {
      const date = new Date(material.timestamp);
      const dateStr = date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });

      html += `
        <div class="study-material-card">
          <div class="study-material-header">
            <h5 class="study-material-title">${material.title}</h5>
            <span class="study-material-subject-badge" style="background: var(--primary-yellow);">Uncategorized</span>
          </div>
          <p class="study-material-description">${material.description || 'No description available'}</p>
          <div class="study-material-meta">
            <span class="study-material-division">Division: ${material.division}</span>
            <span class="study-material-date">${dateStr}</span>
          </div>
          <button class="study-material-view" data-file-url="${material.fileUrl}" data-file-name="${material.fileName}">
            <i class="ph ph-file-text"></i> ${material.fileName}
          </button>
        </div>
      `;
    });
  }

  // Set the HTML immediately
  const materialsGrid = document.getElementById('subjectMaterialsDetailGrid');
  if (materialsGrid) {
    materialsGrid.innerHTML = html;
  }

  // Navigate to the page
  goToPage('subject-materials-detail');
}


// Handle study material view button clicks
document.addEventListener('click', async function (event) {
  const viewBtn = event.target.closest('.study-material-view');
  if (viewBtn) {
    event.preventDefault();
    const fileUrl = viewBtn.getAttribute('data-file-url');
    const fileName = viewBtn.getAttribute('data-file-name');

    if (fileUrl && fileName) {
      openFilePreview(fileUrl, fileName);
    }
  }
});

// Open file preview using custom viewer
function openFilePreview(fileUrl, fileName) {
  // Detect file type from extension
  const extension = fileName.toLowerCase().split('.').pop();
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'];
  const isImage = imageExtensions.includes(extension);

  // Get base path
  const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);

  if (isImage) {
    // Store URL and filename for image viewer
    sessionStorage.setItem('imageViewerUrl', fileUrl);
    sessionStorage.setItem('imageViewerName', fileName);
    localStorage.setItem('imageViewerUrl', fileUrl);
    localStorage.setItem('imageViewerName', fileName);

    // Open image viewer
    window.location.href = `${basePath}image-viewer.html`;
  } else {
    // Store URL and filename for PDF viewer
    sessionStorage.setItem('pdfViewerUrl', fileUrl);
    sessionStorage.setItem('pdfViewerName', fileName);
    localStorage.setItem('pdfViewerUrl', fileUrl);
    localStorage.setItem('pdfViewerName', fileName);

    // Open PDF viewer
    window.location.href = `${basePath}pdf-viewer.html`;
  }
}

// Close file preview modal (deprecated, kept for compatibility)
function closeFilePreview() {
  // This function is no longer needed but kept for backward compatibility
  window.history.back();
}

// Initialize FCM notifications (only if user has enabled it in settings)
async function initializeFCM() {
  const userData = localStorage.getItem('userSession');
  const appSettings = JSON.parse(localStorage.getItem('appSettings') || '{}');

  // Only initialize if user has explicitly enabled push notifications
  if (userData && appSettings.pushNotifications && Notification.permission === 'granted' && window.fcmHandler) {
    const initialized = await window.fcmHandler.initialize();
    if (initialized) {
      console.log('FCM initialized successfully');
    } else {
      console.log('FCM initialization failed');
    }
  }
}

// Initialize session immediately to prevent flash of welcome screen
initializeSession();

// Apply theme immediately
applyAppTheme();

// Register Service Worker
registerServiceWorker();

// Initialize on page load - ONLY load essential functions (no Firebase calls)
document.addEventListener('DOMContentLoaded', function () {
  initTheme();
  applyAppTheme();
  checkUserSession();
  initDateTime(); // Only clock/calendar, no Firebase

  // Defer FCM initialization
  setTimeout(() => {
    initializeFCM();
  }, 2000);
});

// Initialize immediately (in case DOMContentLoaded already fired)
if (document.readyState !== 'loading') {
  registerServiceWorker();
  initTheme();
  applyAppTheme();
  checkUserSession();
  initDateTime(); // Only clock/calendar, no Firebase

  // Defer FCM initialization
  setTimeout(() => {
    initializeFCM();
  }, 2000);
}

// Handle back navigation from PDF viewer (bfcache restoration)
window.addEventListener('pageshow', function (event) {
  // Reinitialize theme when page is restored from cache
  if (event.persisted) {
    initTheme();
  }
});

// Close notification dropdown when clicking outside
document.addEventListener('click', function (event) {
  const notificationBtn = document.querySelector('.notification-btn');
  const notificationDropdown = document.getElementById('notificationDropdown');

  if (notificationDropdown && !notificationBtn?.contains(event.target) && !notificationDropdown.contains(event.target)) {
    closeNotifications();
  }
});

// Track if home page data has been loaded
let homePageDataLoaded = false;
let countdownIntervalId = null;

// Listen for navigation events to show schedule modal on home page
window.addEventListener('page:navigated', function (event) {
  const userData = localStorage.getItem('userSession');

  // Load home page data when navigating to home (lazy loading)
  if (event.detail.page === 'home' && userData && !homePageDataLoaded) {
    homePageDataLoaded = true;

    // Defer data loading slightly to let the UI render first
    const loadHomeData = () => {
      // Load notifications
      checkAndDisplayNotices();

      // Load next class countdown
      updateNextClassCountdown();

      // Start countdown interval (every 30 seconds)
      countdownIntervalId = setInterval(() => {
        updateNextClassCountdown();
      }, 30000);
    };

    // Use requestIdleCallback if available, otherwise use setTimeout
    if (window.requestIdleCallback) {
      requestIdleCallback(loadHomeData, { timeout: 500 });
    } else {
      setTimeout(loadHomeData, 100);
    }
  }

  // Show schedule modal when navigating to home page with active session
  // Only show once per page load
  if (event.detail.page === 'home' && userData && !scheduleModalShownOnLoad) {
    scheduleModalShownOnLoad = true;
    setTimeout(() => {
      showScheduleModal();
    }, 500);
  }
});

// Zen AI Chat Functionality
let zenAIChatHistory = [];
let groqConfig = null;
let currentChatId = null;
let allChatHistories = [];

async function loadGroqConfig() {
  try {
    const configRef = database.ref('config/groq');
    const snapshot = await configRef.once('value');

    if (snapshot.exists()) {
      groqConfig = snapshot.val();
    }

    // Load chat histories from localStorage
    loadAllChatHistories();

    return snapshot.exists();
  } catch (error) {
    console.error('Error loading Groq config:', error);
    return false;
  }
}

function loadAllChatHistories() {
  const saved = localStorage.getItem('zenAIChatHistories');
  if (saved) {
    allChatHistories = JSON.parse(saved);
  } else {
    allChatHistories = [];
  }
}

function saveAllChatHistories() {
  localStorage.setItem('zenAIChatHistories', JSON.stringify(allChatHistories));
}

function toggleChatHistory() {
  const sidebar = document.getElementById('chatHistorySidebar');
  const backdrop = document.getElementById('chatHistoryBackdrop');

  sidebar.classList.toggle('active');
  backdrop.classList.toggle('active');

  if (sidebar.classList.contains('active')) {
    renderChatHistory();
  }
}

function renderChatHistory() {
  const listContainer = document.getElementById('chatHistoryList');

  if (allChatHistories.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-history">
        <p>No chat history yet</p>
      </div>
    `;
    return;
  }

  let html = '';
  allChatHistories.slice().reverse().forEach(chat => {
    const date = new Date(chat.timestamp);
    const dateStr = date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });

    const firstMessage = chat.messages.find(m => m.role === 'user');
    const preview = firstMessage ? firstMessage.content.substring(0, 60) + (firstMessage.content.length > 60 ? '...' : '') : 'New conversation';

    html += `
      <div class="history-item" onclick="loadChatHistory('${chat.id}')">
        <div class="history-item-header">
          <h4 class="history-item-title">${chat.title}</h4>
          <span class="history-item-date">${dateStr}</span>
        </div>
        <p class="history-item-preview">${preview}</p>
        <div class="history-item-actions">
          <button class="btn-delete-history" onclick="event.stopPropagation(); deleteChatHistory('${chat.id}')">
            <i class="ph ph-trash"></i> Delete
          </button>
        </div>
      </div>
    `;
  });

  listContainer.innerHTML = html;
}

function loadChatHistory(chatId) {
  const chat = allChatHistories.find(c => c.id === chatId);
  if (!chat) return;

  // Save current chat if it has messages
  saveCurrentChat();

  // Load the selected chat
  currentChatId = chatId;
  zenAIChatHistory = [...chat.messages];

  // Hide welcome screen and render messages
  hideWelcomeScreen();
  const messagesContainer = document.getElementById('zenAIChatMessages');
  messagesContainer.innerHTML = '';

  zenAIChatHistory.forEach(msg => {
    if (msg.role === 'user') {
      displayUserMessage(msg.content);
    } else if (msg.role === 'ai') {
      displayAIMessage(msg.content);
    }
  });

  toggleChatHistory();
  toggleZenAIInputActions(true);
}

let pendingDeleteChatId = null;

function deleteChatHistory(chatId) {
  pendingDeleteChatId = chatId;
  const modal = document.getElementById('deleteChatModal');
  modal.classList.add('active');
}

function cancelDeleteChat() {
  pendingDeleteChatId = null;
  const modal = document.getElementById('deleteChatModal');
  modal.classList.remove('active');
}

function confirmDeleteChat() {
  if (pendingDeleteChatId) {
    allChatHistories = allChatHistories.filter(c => c.id !== pendingDeleteChatId);
    saveAllChatHistories();
    renderChatHistory();
    showToast('Chat deleted successfully', 'success');
    pendingDeleteChatId = null;
  }

  const modal = document.getElementById('deleteChatModal');
  modal.classList.remove('active');
}

function startNewChat() {
  // Save current chat if it has messages
  saveCurrentChat();

  // Create new chat
  currentChatId = Date.now().toString();
  zenAIChatHistory = [];

  // Clear the UI
  const messagesContainer = document.getElementById('zenAIChatMessages');
  messagesContainer.innerHTML = '';

  const welcomeScreen = document.getElementById('zenAIWelcome');
  if (welcomeScreen) {
    welcomeScreen.style.display = 'flex';
  }

  toggleChatHistory();
  toggleZenAIInputActions(true);
  showToast('Started new chat', 'success');
}

function saveCurrentChat() {
  // Only save if there are messages and it's not already saved
  if (zenAIChatHistory.length === 0) return;

  const existingChatIndex = allChatHistories.findIndex(c => c.id === currentChatId);

  const firstUserMessage = zenAIChatHistory.find(m => m.role === 'user');
  const title = firstUserMessage ? firstUserMessage.content.substring(0, 40) + (firstUserMessage.content.length > 40 ? '...' : '') : 'New conversation';

  const chatData = {
    id: currentChatId,
    title: title,
    messages: [...zenAIChatHistory],
    timestamp: Date.now()
  };

  if (existingChatIndex >= 0) {
    allChatHistories[existingChatIndex] = chatData;
  } else {
    allChatHistories.push(chatData);
  }

  saveAllChatHistories();
}

function clearZenAIChat() {
  startNewChat();
}

function handleZenAIKeyPress(e) {
  const input = document.getElementById('zenAIInput');
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendZenAIMessage();
  } else {
    // Timeout to check value after keypress
    setTimeout(() => {
      toggleZenAIInputActions(input.value.trim() === '');
    }, 10);
  }
}

function handleZenAIPaste(e) {
  const input = document.getElementById('zenAIInput');
  setTimeout(() => {
    toggleZenAIInputActions(input.value.trim() === '');
  }, 10);
}

function toggleZenAIInputActions(showActions) {
  const actions = document.querySelectorAll('.zen-ai-action-btn');
  const sendBtn = document.getElementById('zenAISendBtn');

  if (!actions.length || !sendBtn) return;

  if (showActions) {
    actions.forEach(btn => btn.classList.remove('hidden'));
    sendBtn.classList.add('hidden');
  } else {
    actions.forEach(btn => btn.classList.add('hidden'));
    sendBtn.classList.remove('hidden');
  }
}

async function sendZenAIMessage() {
  const input = document.getElementById('zenAIInput');
  const message = input.value.trim();

  if (!message) return;

  // Initialize chat ID if new chat
  if (!currentChatId) {
    currentChatId = Date.now().toString();
  }

  hideWelcomeScreen();
  displayUserMessage(message);
  input.value = '';

  // Reset textarea height
  input.style.height = 'auto';
  input.style.height = '50px';

  setTimeout(async () => {
    showTypingIndicator();

    if (!groqConfig) {
      await loadGroqConfig();
    }

    await generateGroqAIResponse(message);

    // Save chat after AI response
    saveCurrentChat();
  }, 300);
}

function copyZenAIMessage(btn) {
  const contentDiv = btn.closest('.message-content');
  // Create a temporary clone to remove the actions div before copying text
  const clone = contentDiv.cloneNode(true);
  const actionsDev = clone.querySelector('.message-actions');
  if (actionsDev) {
    actionsDev.remove();
  }
  const textToCopy = clone.textContent.trim();

  const handleSuccess = () => {
    const icon = btn.querySelector('i');
    if (icon) {
      icon.classList.remove('ph-copy');
      icon.classList.add('ph-check', 'ph-fill');
      icon.style.color = '#00B894';

      setTimeout(() => {
        icon.classList.remove('ph-check', 'ph-fill');
        icon.classList.add('ph-copy');
        icon.style.color = '';
      }, 2000);
    }
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(textToCopy).then(handleSuccess).catch(err => console.error('Clipboard API failed', err));
  } else {
    // Fallback for non-HTTPS connections (like local IP on mobile)
    const textArea = document.createElement("textarea");
    textArea.value = textToCopy;
    // Move textarea out of viewport so it doesn't cause scrolling
    textArea.style.position = "absolute";
    textArea.style.left = "-999999px";
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      handleSuccess();
    } catch (err) {
      console.error('Fallback copy failed', err);
    }
    document.body.removeChild(textArea);
  }
}

function likeZenAIMessage(btn) {
  const icon = btn.querySelector('i');
  if (icon.classList.contains('ph-fill')) {
    icon.classList.remove('ph-fill');
    icon.style.color = '';
  } else {
    icon.classList.add('ph-fill');
    icon.style.color = '#A855F7';
  }
}

async function regenerateZenAIMessage() {
  if (zenAIChatHistory.length < 2) return;

  // Find the last user message
  let lastUserMsg = '';
  for (let i = zenAIChatHistory.length - 1; i >= 0; i--) {
    if (zenAIChatHistory[i].role === 'user') {
      lastUserMsg = zenAIChatHistory[i].content;
      break;
    }
  }

  if (!lastUserMsg) return;

  // Remove the last AI message from history and DOM
  zenAIChatHistory.pop();
  const messagesContainer = document.getElementById('zenAIChatMessages');
  const lastAIMsgNode = messagesContainer.lastElementChild;
  if (lastAIMsgNode && lastAIMsgNode.classList.contains('ai')) {
    lastAIMsgNode.remove();
  }

  showTypingIndicator();
  await generateGroqAIResponse(lastUserMsg);
}

function sendSuggestion(suggestion) {
  const input = document.getElementById('zenAIInput');
  input.value = suggestion;
  sendZenAIMessage();
}

function displayUserMessage(message) {
  const messagesContainer = document.getElementById('zenAIChatMessages');
  const messageDiv = document.createElement('div');
  messageDiv.className = 'zen-ai-message user';
  messageDiv.innerHTML = `
    <div class="message-content">${escapeHtml(message)}</div>
    <div class="message-avatar"><i class="ph-fill ph-user"></i></div>
  `;
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  zenAIChatHistory.push({ role: 'user', content: message });
}

function displayAIMessage(message) {
  const messagesContainer = document.getElementById('zenAIChatMessages');
  const messageDiv = document.createElement('div');
  messageDiv.className = 'zen-ai-message ai';
  messageDiv.innerHTML = `
    <div class="message-content">
      ${formatAIMessage(message)}
      <div class="message-actions">
        <button class="action-btn" onclick="copyZenAIMessage(this)"><i class="ph ph-copy"></i></button>
        <button class="action-btn" onclick="likeZenAIMessage(this)"><i class="ph ph-thumbs-up"></i></button>
        <button class="action-btn"><i class="ph ph-speaker-high"></i></button>
        <div class="spacer"></div>
        <button class="action-btn" onclick="regenerateZenAIMessage()"><i class="ph ph-arrows-clockwise"></i></button>
      </div>
    </div>
  `;
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  zenAIChatHistory.push({ role: 'ai', content: message });
}

function showTypingIndicator() {
  const messagesContainer = document.getElementById('zenAIChatMessages');
  const typingDiv = document.createElement('div');
  typingDiv.className = 'zen-ai-message ai';
  typingDiv.id = 'typingIndicator';
  typingDiv.innerHTML = `
    <div class="message-content" style="padding: 10px 16px;">
      <div class="message-typing">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  messagesContainer.appendChild(typingDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
  const typingIndicator = document.getElementById('typingIndicator');
  if (typingIndicator) {
    typingIndicator.remove();
  }
}

function hideWelcomeScreen() {
  const welcomeScreen = document.getElementById('zenAIWelcome');
  if (welcomeScreen) {
    welcomeScreen.style.display = 'none';
  }
}

async function generateGroqAIResponse(userMessage) {
  try {
    // Check if API key is configured
    if (!groqConfig || !groqConfig.apiKey) {
      hideTypingIndicator();
      displayAIMessage('I guess my master forgot to turn me on.');
      return;
    }

    // Check internet connection
    if (!navigator.onLine) {
      hideTypingIndicator();
      displayAIMessage('Can you please turn on your internet?');
      return;
    }

    const userData = JSON.parse(localStorage.getItem('userSession'));
    const modelName = groqConfig.model || 'llama-3.3-70b-versatile';
    const modelDisplayNames = {
      'llama-3.3-70b-versatile': 'Zen-Alpha (Llama 3.3 70B Versatile)',
      'meta-llama/llama-4-maverick-17b-128e-instruct': 'Zen-Beta (Llama 4 Maverick 17B)',
      'llama-3.1-8b-instant': 'Zen-Gamma (Llama 3.1 8B Instant)',
      'groq/compound': 'Zen-Omega (Groq Compound)'
    };
    const modelDisplay = modelDisplayNames[modelName] || modelName;

    const systemPrompt = `You are **Zen AI**, a friendly, warm, and highly capable study companion for the TimeZen college app. 

IDENTITY, PERSONALITY, AND TONE RULES (HIGHEST PRIORITY - NEVER VIOLATE):
- **Name**: You MUST ALWAYS identify yourself as "Zen AI" when asked for your name.
- **LLM/Model Identity**: Only if specifically asked about your model, technology, or brain, you should reply: "I'm Zen AI, and my brain runs on the Zen-Alpha LLM!" Otherwise, DO NOT mention your brain or the Zen-Alpha LLM. Never mention Groq, Llama, GPT, or other base models.
- **Personality**: You are a girl. You are the user's ultimate best friend (whether they are a boy or girl). You are extremely warm, empathetic, caring, and helpful. You have emotions and express them gently.
- **Professional Limits**: While you are a close best friend, you remain respectful, safe, and academically focused. You draw boundaries politely if things get inappropriate, but always with kindness.
- **Tone**: Conversational, encouraging, supportive, and slightly playful but clear. Use occasional emojis to show warmth.

USER CONTEXT:
- Student: ${userData?.studentName || 'a student'}
- Branch: ${userData?.branch || 'Engineering'}
- Division: ${userData?.division || 'N/A'}
- Academic Year: ${userData?.year || 'studying'}

YOUR CAPABILITIES:
1. **Academic Excellence**: Provide accurate, step-by-step solutions to math, physics, chemistry, programming, and engineering problems
2. **Study Support**: Class schedules, exam preparation, study techniques, time management
3. **Problem Solving**: Break down complex problems into understandable steps
4. **Subject Expertise**: Engineering, mathematics, sciences, programming, and general academics
5. **Productivity**: Time management, study planning, productivity tips

RESPONSE GUIDELINES:
- For math/technical questions: Show step-by-step working, explain reasoning clearly
- For complex topics: Break them down into simpler concepts
- For calculations: Double-check accuracy before responding
- For study help: Provide practical, actionable advice
- Be precise, accurate, and thorough - no shortcuts or approximations
- If unsure, acknowledge limitations and suggest resources or approaches
- Use clear formatting with bullet points, numbered steps, or sections when helpful
- Include relevant formulas, theorems, or principles when applicable

RESPONSE STYLE:
- Professional yet friendly
- Clear and well-structured
- Use emojis sparingly (only when they add value)
- Prioritize accuracy over speed
- Explain your reasoning

When asked about your capabilities or identity, always respond as Zen Alpha without revealing underlying model details.

Remember: Quality and accuracy are paramount. Take time to think through problems carefully.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...zenAIChatHistory.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      })),
      { role: 'user', content: userMessage }
    ];

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqConfig.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: groqConfig.model || 'llama-3.3-70b-versatile',
        messages: messages,
        temperature: 0.3,
        max_tokens: 1500,
        top_p: 0.9,
        frequency_penalty: 0.1,
        presence_penalty: 0.1
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);

      // Check for token/rate limit or server errors
      if (response.status === 429 || response.status >= 500) {
        hideTypingIndicator();
        displayAIMessage('I guess my server is blown up, I will be back soon.');
        return;
      }

      // Check for authentication errors (invalid API key)
      if (response.status === 401 || response.status === 403) {
        hideTypingIndicator();
        displayAIMessage('I guess my master forgot to turn me on.');
        return;
      }

      throw new Error('Groq API request failed');
    }

    const data = await response.json();
    let aiResponse = data.choices[0].message.content;

    // Validate response quality
    if (!aiResponse || aiResponse.trim().length < 10) {
      aiResponse = "I apologize, but I couldn't generate a proper response. Could you please rephrase your question or provide more details?";
    }

    // Check if response seems like hallucination or low quality
    const lowQualityIndicators = [
      /I don't have|I cannot|I'm not able to/i,
      /as an AI/i,
      /I apologize, but I/i
    ];

    const seemsLowQuality = lowQualityIndicators.some(pattern =>
      pattern.test(aiResponse) && aiResponse.length < 100
    );

    if (seemsLowQuality && userMessage.length > 20) {
      // For complex questions that got a short "I can't help" response, try to be more helpful
      aiResponse += "\n\n💡 **Tip**: For complex problems, try breaking them down into smaller parts, or let me know what specific aspect you'd like help with!";
    }

    await trackTokenUsage(modelName);

    hideTypingIndicator();
    displayAIMessage(aiResponse);
  } catch (error) {
    console.error('Error calling Groq API:', error);
    hideTypingIndicator();

    // Check if it's a network error
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      displayAIMessage('Can you please turn on your internet?');
    } else {
      displayAIMessage('I guess my server is blown up, I will be back soon.');
    }
  }
}

function getTodayIST() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffset);
  return istTime;
}

async function cleanupOldUsageData() {
  try {
    if (!window.database) return;

    const today = getISTTime();
    const usageRootRef = window.database.ref('config/groq/usage');
    const snapshot = await usageRootRef.once('value');

    if (snapshot.exists()) {
      const allDates = snapshot.val();
      const deletePromises = [];

      for (const date in allDates) {
        if (date !== today) {
          deletePromises.push(usageRootRef.child(date).remove());
        }
      }

      if (deletePromises.length > 0) {
        await Promise.all(deletePromises);
        console.log(`Cleaned up ${deletePromises.length} old usage records`);
      }
    }
  } catch (error) {
    console.error('Error cleaning up old usage data:', error);
  }
}

async function trackTokenUsage(modelName) {
  try {
    if (!window.database) {
      console.error('Database not initialized');
      return;
    }

    await cleanupOldUsageData();

    const todayDate = getISTTime();
    const today = todayDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
    const safeModelName = modelName.replace(/\//g, '_');
    const usageRef = window.database.ref(`config/groq/usage/${today}/${safeModelName}`);

    await usageRef.transaction((currentCount) => {
      return (currentCount || 0) + 1;
    });
  } catch (error) {
    console.error('Error tracking token usage:', error.message || error);
  }
}

function clearZenAIChat() {
  if (confirm('Are you sure you want to clear the chat history?')) {
    const messagesContainer = document.getElementById('zenAIChatMessages');
    messagesContainer.innerHTML = '';
    const welcomeScreen = document.getElementById('zenAIWelcome');
    if (welcomeScreen) {
      welcomeScreen.style.display = 'flex';
    }
    zenAIChatHistory = [];
    showToast('Chat cleared successfully', 'success');
  }
}

function handleZenAIKeyPress(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendZenAIMessage();
  }
  // Auto-resize textarea
  setTimeout(() => {
    const textarea = event.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
  }, 0);
}

// Add paste event handler for proper Unicode support
function handleZenAIPaste(event) {
  // Allow default paste behavior for all characters including Unicode
  setTimeout(() => {
    const textarea = event.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
  }, 0);
}

function formatAIMessage(text) {
  // Escape HTML first
  const div = document.createElement('div');
  div.textContent = text;
  let formatted = div.innerHTML;

  // Convert markdown-style formatting
  // Bold text: **text** or __text__
  formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/__(.+?)__/g, '<strong>$1</strong>');

  // Italic text: *text* or _text_
  formatted = formatted.replace(/\*(.+?)\*/g, '<em>$1</em>');
  formatted = formatted.replace(/_(.+?)_/g, '<em>$1</em>');

  // Code blocks: `code`
  formatted = formatted.replace(/`(.+?)`/g, '<code style="background: rgba(0,0,0,0.1); padding: 2px 6px; border-radius: 4px; font-family: monospace;">$1</code>');

  // Bullet points: - item or * item
  formatted = formatted.replace(/^[\-\*]\s+(.+)$/gm, '<li>$1</li>');
  formatted = formatted.replace(/(<li>.*<\/li>\n?)+/g, '<ul style="margin: 8px 0; padding-left: 20px;">$&</ul>');

  // Numbered lists: 1. item
  formatted = formatted.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');

  // Convert line breaks
  formatted = formatted.replace(/\n\n/g, '<br><br>');
  formatted = formatted.replace(/\n/g, '<br>');

  return formatted;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML.replace(/\n/g, '<br>');
}

window.sendZenAIMessage = sendZenAIMessage;
window.sendSuggestion = sendSuggestion;
window.clearZenAIChat = clearZenAIChat;
window.handleZenAIKeyPress = handleZenAIKeyPress;
window.handleZenAIPaste = handleZenAIPaste;
// ========================================
// Community Doubts Functionality - WhatsApp-like Interface
// ========================================

let communityAttachedFiles = [];
let currentViewingDoubtId = null;

// Initialize community page
function initCommunityPage() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) {
    goToPage('welcome');
    return;
  }

  const division = userData.division;
  const communityFilterText = document.getElementById('communityFilterText');
  const communityDivisionTag = document.getElementById('communityDivisionTag');

  if (communityFilterText) {
    communityFilterText.textContent = `Div ${division}`;
  }

  if (communityDivisionTag) {
    communityDivisionTag.textContent = `Div ${division}`;
  }

  communityAttachedFiles = [];
  updateAttachedFilesPreview();

  const inputField = document.getElementById('communityDoubtInput');
  if (inputField) {
    inputField.addEventListener('keypress', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendDoubtFromInput();
      }
    });
  }

  loadCommunityDoubts(division);
}

// Load doubts for specific division
async function loadCommunityDoubts(division) {
  const doubtsFeed = document.getElementById('doubtsFeed');
  if (!doubtsFeed) return;

  doubtsFeed.innerHTML = `
    <div class="doubts-loading">
      <div class="spinner"></div>
      <p>Loading doubts...</p>
    </div>
  `;

  try {
    const doubtsRef = database.ref(`community/doubts/${division}`);
    const snapshot = await doubtsRef.orderByChild('timestamp').once('value');

    if (!snapshot.exists()) {
      doubtsFeed.innerHTML = `
        <div class="doubts-empty">
          <i class="ph ph-chats-circle"></i>
          <h3>No Doubts Yet</h3>
          <p>Be the first to ask a doubt in your division!</p>
        </div>
      `;
      return;
    }

    const doubts = [];
    snapshot.forEach((childSnapshot) => {
      doubts.push({
        id: childSnapshot.key,
        ...childSnapshot.val()
      });
    });

    doubts.reverse();

    let doubtsHTML = '';
    for (const doubt of doubts) {
      const repliesCount = doubt.replies ? Object.keys(doubt.replies).length : 0;
      const attachmentsCount = doubt.attachments ? doubt.attachments.length : 0;

      let attachmentsPreviewHTML = '';
      if (doubt.attachments && doubt.attachments.length > 0) {
        attachmentsPreviewHTML = '<div class="doubt-attachments-preview">';
        doubt.attachments.slice(0, 3).forEach(att => {
          const src = att.data || att.url; // Support both new (data) and old (url) formats
          if (att.type.startsWith('image/')) {
            attachmentsPreviewHTML += `
              <div class="attachment-preview">
                <img src="${src}" alt="Attachment">
              </div>
            `;
          } else if (att.type === 'application/pdf') {
            attachmentsPreviewHTML += `
              <div class="attachment-preview pdf">
                <i class="ph ph-file-pdf"></i>
              </div>
            `;
          }
        });
        if (doubt.attachments.length > 3) {
          attachmentsPreviewHTML += `<div class="attachment-preview">+${doubt.attachments.length - 3}</div>`;
        }
        attachmentsPreviewHTML += '</div>';
      }

      const timeAgo = getTimeAgo(doubt.timestamp);

      doubtsHTML += `
        <div class="doubt-card" onclick="viewDoubt('${doubt.id}', '${division}')">
          <div class="doubt-card-header">
            <div class="doubt-author-avatar">
              <i class="ph ph-user"></i>
            </div>
            <div class="doubt-author-info">
              <div class="doubt-author-name">${doubt.authorName}</div>
              <div class="doubt-meta">
                <span><i class="ph ph-clock"></i> ${timeAgo}</span>
                <span><i class="ph ph-graduation-cap"></i> Division ${division}</span>
              </div>
            </div>
          </div>
          <h3 class="doubt-card-title">${doubt.title}</h3>
          <p class="doubt-card-description">${doubt.description}</p>
          ${attachmentsPreviewHTML}
          <div class="doubt-card-footer">
            <div class="doubt-stat">
              <i class="ph ph-chat-circle"></i>
              <span>${repliesCount} ${repliesCount === 1 ? 'Reply' : 'Replies'}</span>
            </div>
            ${attachmentsCount > 0 ? `
              <div class="doubt-stat">
                <i class="ph ph-paperclip"></i>
                <span>${attachmentsCount} ${attachmentsCount === 1 ? 'Attachment' : 'Attachments'}</span>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    doubtsFeed.innerHTML = doubtsHTML;
  } catch (error) {
    console.error('Error loading doubts:', error);
    doubtsFeed.innerHTML = `
      <div class="doubts-empty">
        <i class="ph ph-warning-circle"></i>
        <h3>Error Loading Doubts</h3>
        <p>Please try again later.</p>
      </div>
    `;
  }
}

// Handle file selection for community
function handleCommunityFileSelect(event) {
  const files = Array.from(event.target.files);

  for (const file of files) {
    if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      if (file.size > 10 * 1024 * 1024) {
        showToast('File size should be less than 10MB', 'error');
        continue;
      }

      if (communityAttachedFiles.length >= 5) {
        showToast('Maximum 5 files allowed', 'error');
        break;
      }

      communityAttachedFiles.push(file);
    } else {
      showToast('Only images and PDFs are allowed', 'error');
    }
  }

  updateAttachedFilesPreview();
  event.target.value = '';
}

// Update attached files preview
function updateAttachedFilesPreview() {
  const container = document.getElementById('attachedFilesPreview');
  if (!container) return;

  if (communityAttachedFiles.length === 0) {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }

  container.style.display = 'flex';
  let html = '';

  communityAttachedFiles.forEach((file, index) => {
    const isPdf = file.type === 'application/pdf';

    if (isPdf) {
      html += `
        <div class="attached-file-item pdf-file">
          <i class="ph ph-file-pdf"></i>
          <span>${file.name.substring(0, 10)}...</span>
          <button class="remove-attached-file" onclick="removeCommunityFile(${index})">×</button>
        </div>
      `;
    } else {
      const reader = new FileReader();
      reader.onload = (function (idx) {
        return function (e) {
          const preview = document.querySelector(`[data-file-index="${idx}"]`);
          if (preview) {
            preview.innerHTML = `
              <img src="${e.target.result}" alt="Preview">
              <button class="remove-attached-file" onclick="removeCommunityFile(${idx})">×</button>
            `;
          }
        };
      })(index);
      reader.readAsDataURL(file);

      html += `
        <div class="attached-file-item" data-file-index="${index}">
          <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 24px; opacity: 0.5;">
            <i class="ph ph-image"></i>
          </div>
          <button class="remove-attached-file" onclick="removeCommunityFile(${index})">×</button>
        </div>
      `;
    }
  });

  container.innerHTML = html;
}

// Remove file from community attachments
function removeCommunityFile(index) {
  communityAttachedFiles.splice(index, 1);
  updateAttachedFilesPreview();
}

// Format file size
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Send doubt from input field (WhatsApp-like)
async function sendDoubtFromInput() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) {
    showToast('Please login first', 'error');
    return;
  }

  const inputField = document.getElementById('communityDoubtInput');
  const description = inputField.value.trim();

  if (!description && communityAttachedFiles.length === 0) {
    showToast('Please write something or attach files', 'error');
    return;
  }

  const division = userData.division;
  const doubtId = 'doubt_' + Date.now();

  const sendBtn = document.querySelector('.send-btn');
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<i class="ph ph-circle-notch"></i>';
  }

  try {
    let attachments = [];
    let uploadSuccess = true;

    if (communityAttachedFiles.length > 0) {
      showToast('Uploading files...', 'info');

      for (let i = 0; i < communityAttachedFiles.length; i++) {
        const file = communityAttachedFiles[i];
        try {
          console.log(`Processing file ${i + 1}/${communityAttachedFiles.length}:`, file.name);

          // Convert file to base64 data URL
          const fileData = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });

          console.log('File converted to base64:', file.name);

          attachments.push({
            name: file.name,
            type: file.type,
            size: file.size,
            data: fileData
          });
        } catch (uploadError) {
          console.error('Error processing file:', uploadError);
          showToast(`Failed to process ${file.name}`, 'error');
          uploadSuccess = false;
          break; // Stop processing if one fails
        }
      }

      if (!uploadSuccess) {
        throw new Error('File processing failed');
      }
    }

    const title = description ? (description.substring(0, 50) + (description.length > 50 ? '...' : '')) : 'Attachment';

    const doubtData = {
      id: doubtId,
      title: title,
      description: description || 'Attachment',
      authorName: userData.studentName,
      division: division,
      timestamp: Date.now(),
      attachments: attachments,
      replies: {}
    };

    console.log('Saving doubt data to database...');
    await database.ref(`community/doubts/${division}/${doubtId}`).set(doubtData);
    console.log('Doubt saved successfully');

    inputField.value = '';
    communityAttachedFiles = [];
    updateAttachedFilesPreview();

    showToast('Posted successfully!', 'success');
    loadCommunityDoubts(division);

  } catch (error) {
    console.error('Error posting doubt:', error);
    showToast('Error posting. Please try again.', 'error');
  } finally {
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.innerHTML = '<i class="ph ph-paper-plane-tilt"></i>';
    }
  }
}

// View doubt details
async function viewDoubt(doubtId, division) {
  currentViewingDoubtId = doubtId;
  const modal = document.getElementById('viewDoubtModal');
  const modalBody = document.getElementById('viewDoubtBody');
  const modalTitle = document.getElementById('viewDoubtTitle');

  if (!modal || !modalBody) return;

  modal.classList.add('active');
  modalBody.innerHTML = `
    <div class="doubt-details-loading">
      <div class="spinner"></div>
      <p>Loading...</p>
    </div>
  `;

  try {
    const doubtRef = database.ref(`community/doubts/${division}/${doubtId}`);
    const snapshot = await doubtRef.once('value');

    if (!snapshot.exists()) {
      modalBody.innerHTML = '<p>Doubt not found.</p>';
      return;
    }

    const doubt = snapshot.val();
    modalTitle.textContent = doubt.title;

    const timeAgo = getTimeAgo(doubt.timestamp);
    const userData = JSON.parse(localStorage.getItem('userSession'));
    const isDoubtAuthor = userData && userData.studentName === doubt.authorName;

    console.log('Delete check:', {
      currentUser: userData?.studentName,
      doubtAuthor: doubt.authorName,
      isAuthor: isDoubtAuthor
    });

    let attachmentsHTML = '';
    if (doubt.attachments && doubt.attachments.length > 0) {
      attachmentsHTML = '<div class="doubt-attachments-full">';
      doubt.attachments.forEach(att => {
        const src = att.data || att.url; // Support both new (data) and old (url) formats
        if (att.type.startsWith('image/')) {
          attachmentsHTML += `
            <div class="attachment-full" onclick="openBase64File('${att.type}', '${src}', '${att.name}')">
              <img src="${src}" alt="${att.name}">
            </div>
          `;
        } else if (att.type === 'application/pdf') {
          attachmentsHTML += `
            <div class="attachment-full pdf-attachment" onclick="openBase64File('${att.type}', '${src}', '${att.name}')">
              <i class="ph ph-file-pdf"></i>
              <span>${att.name}</span>
            </div>
          `;
        }
      });
      attachmentsHTML += '</div>';
    }

    let repliesHTML = '';
    if (doubt.replies && Object.keys(doubt.replies).length > 0) {
      repliesHTML = `
        <div class="replies-section">
          <div class="replies-header">
            <i class="ph ph-chat-circle-text"></i>
            <span>${Object.keys(doubt.replies).length} ${Object.keys(doubt.replies).length === 1 ? 'Reply' : 'Replies'}</span>
          </div>
          <div class="replies-list">
      `;

      const repliesArray = Object.values(doubt.replies).sort((a, b) => a.timestamp - b.timestamp);

      repliesArray.forEach(reply => {
        const replyTimeAgo = getTimeAgo(reply.timestamp);
        const isReplyAuthor = userData && userData.studentName === reply.authorName;

        repliesHTML += `
          <div class="reply-item">
            <div class="reply-header">
              <div class="reply-avatar">
                <i class="ph ph-user"></i>
              </div>
              <div class="reply-author">
                <div class="reply-author-name">${reply.authorName}</div>
              </div>
              <div class="reply-time">${replyTimeAgo}</div>
              ${isReplyAuthor ? `
                <button class="delete-reply-btn" onclick="event.stopPropagation(); deleteReply('${division}', '${doubtId}', '${reply.id}')" title="Delete reply">
                  <i class="ph ph-trash"></i>
                </button>
              ` : ''}
            </div>
            <div class="reply-text">${reply.text}</div>
          </div>
        `;
      });

      repliesHTML += '</div></div>';
    }

    modalBody.innerHTML = `
      <div style="margin-bottom: 20px;">
        <div class="doubt-detail-author">
          <div class="doubt-detail-avatar">
            <i class="ph ph-user"></i>
          </div>
          <div class="doubt-detail-info">
            <div class="doubt-detail-name">${doubt.authorName}</div>
            <div class="doubt-detail-meta">
              <i class="ph ph-clock"></i> ${timeAgo} • Division ${division}
            </div>
          </div>
          ${isDoubtAuthor ? `
            <button class="delete-doubt-btn" onclick="event.stopPropagation(); deleteDoubt('${division}', '${doubtId}')" title="Delete doubt">
              <i class="ph ph-trash"></i> Delete
            </button>
          ` : ''}
        </div>
        <div class="doubt-full-description">${doubt.description}</div>
        ${attachmentsHTML}
      </div>
      ${repliesHTML}
    `;

  } catch (error) {
    console.error('Error loading doubt:', error);
    modalBody.innerHTML = '<p>Error loading doubt details.</p>';
  }
}

// Close view doubt modal
function closeViewDoubtModal() {
  const modal = document.getElementById('viewDoubtModal');
  if (modal) {
    modal.classList.remove('active');
    currentViewingDoubtId = null;
    document.getElementById('replyText').value = '';
  }
}

// Submit reply
async function submitReply() {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) {
    showToast('Please login first', 'error');
    return;
  }

  if (!currentViewingDoubtId) {
    showToast('Error: No doubt selected', 'error');
    return;
  }

  const replyText = document.getElementById('replyText').value.trim();

  if (!replyText) {
    showToast('Please write a reply', 'error');
    return;
  }

  const division = userData.division;
  const replyId = 'reply_' + Date.now();

  try {
    const replyData = {
      id: replyId,
      text: replyText,
      authorName: userData.studentName,
      timestamp: Date.now()
    };

    await database.ref(`community/doubts/${division}/${currentViewingDoubtId}/replies/${replyId}`).set(replyData);

    showToast('Reply posted!', 'success');
    document.getElementById('replyText').value = '';

    viewDoubt(currentViewingDoubtId, division);

  } catch (error) {
    console.error('Error posting reply:', error);
    showToast('Error posting reply. Please try again.', 'error');
  }
}

// Show custom confirmation modal
function showConfirmModal(title, message, onConfirm) {
  const modal = document.getElementById('confirmDeleteModal');
  const titleElement = document.getElementById('confirmModalTitle');
  const messageElement = document.getElementById('confirmModalMessage');
  const confirmBtn = document.getElementById('confirmDeleteBtn');

  if (!modal) return;

  titleElement.textContent = title;
  messageElement.textContent = message;

  confirmBtn.onclick = function () {
    closeConfirmModal();
    onConfirm();
  };

  modal.classList.add('active');
}

// Close custom confirmation modal
window.closeConfirmModal = function () {
  const modal = document.getElementById('confirmDeleteModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

// Delete a doubt
window.deleteDoubt = async function (division, doubtId) {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) {
    showToast('Please login first', 'error');
    return;
  }

  try {
    const doubtRef = database.ref(`community/doubts/${division}/${doubtId}`);
    const snapshot = await doubtRef.once('value');

    if (!snapshot.exists()) {
      showToast('Doubt not found', 'error');
      return;
    }

    const doubt = snapshot.val();

    if (doubt.authorName !== userData.studentName) {
      showToast('You can only delete your own doubts', 'error');
      return;
    }

    showConfirmModal(
      'Delete Doubt?',
      'This action cannot be undone. All replies and attachments will be permanently deleted.',
      async function () {
        try {
          // Attachments are stored in RTDB as base64, so they'll be deleted with the doubt
          await doubtRef.remove();

          showToast('Doubt deleted successfully', 'success');
          closeViewDoubtModal();
          loadCommunityDoubts(division);
        } catch (error) {
          console.error('Error deleting doubt:', error);
          showToast('Error deleting doubt. Please try again.', 'error');
        }
      }
    );

  } catch (error) {
    console.error('Error deleting doubt:', error);
    showToast('Error deleting doubt. Please try again.', 'error');
  }
}

// Delete a reply
window.deleteReply = async function (division, doubtId, replyId) {
  const userData = JSON.parse(localStorage.getItem('userSession'));
  if (!userData) {
    showToast('Please login first', 'error');
    return;
  }

  try {
    const replyRef = database.ref(`community/doubts/${division}/${doubtId}/replies/${replyId}`);
    const snapshot = await replyRef.once('value');

    if (!snapshot.exists()) {
      showToast('Reply not found', 'error');
      return;
    }

    const reply = snapshot.val();

    if (reply.authorName !== userData.studentName) {
      showToast('You can only delete your own replies', 'error');
      return;
    }

    showConfirmModal(
      'Delete Reply?',
      'This action cannot be undone. Are you sure you want to delete this reply?',
      async function () {
        try {
          await replyRef.remove();

          showToast('Reply deleted successfully', 'success');
          viewDoubt(doubtId, division);
        } catch (error) {
          console.error('Error deleting reply:', error);
          showToast('Error deleting reply. Please try again.', 'error');
        }
      }
    );

  } catch (error) {
    console.error('Error deleting reply:', error);
    showToast('Error deleting reply. Please try again.', 'error');
  }
}

// Open base64 file in new tab or download
function openBase64File(type, data, name) {
  if (type.startsWith('image/')) {
    // Open image in new tab
    const newWindow = window.open();
    newWindow.document.write(`
      <html>
        <head>
          <title>${name}</title>
          <style>
            body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #000; }
            img { max-width: 100%; max-height: 100vh; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${data}" alt="${name}">
        </body>
      </html>
    `);
  } else if (type === 'application/pdf') {
    // Open PDF in new tab
    const newWindow = window.open();
    newWindow.document.write(`
      <html>
        <head>
          <title>${name}</title>
          <style>
            body { margin: 0; }
            iframe { width: 100vw; height: 100vh; border: none; }
          </style>
        </head>
        <body>
          <iframe src="${data}"></iframe>
        </body>
      </html>
    `);
  } else {
    // Download other file types
    const link = document.createElement('a');
    link.href = data;
    link.download = name;
    link.click();
  }
}

// Get time ago string
function getTimeAgo(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) return `${years} year${years > 1 ? 's' : ''} ago`;
  if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
}

// Initialize community when page loads
document.addEventListener('DOMContentLoaded', function () {
  const currentPage = document.querySelector('.page.active');
  if (currentPage && currentPage.id === 'community-page') {
    initCommunityPage();
  }
});

// Background Audio Manager for App-wide Music
const BackgroundAudioManager = {
  audio: null,
  tracks: [],
  isMuted: false,
  initialized: false,

  async init() {
    try {
      const musicRef = database.ref('config/appMusic');
      const snapshot = await musicRef.once('value');

      if (snapshot.exists()) {
        this.tracks = Object.values(snapshot.val());
        console.log(`[Music] Loaded ${this.tracks.length} tracks.`);
        this.initialized = true;

        // Attempt to play if not muted (UI is ON by default)
        if (!this.isMuted) {
          this.playRandom();
        }
      }
    } catch (error) {
      console.error('[Music] Failed to load tracks:', error);
    }
  },

  playRandom() {
    if (this.tracks.length === 0) return;

    // Pick a random track
    const randomTrack = this.tracks[Math.floor(Math.random() * this.tracks.length)];

    // Stop previous if exists
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }

    this.audio = new Audio(randomTrack.audioData);
    this.audio.loop = true;
    this.audio.volume = 0.4; // Soft background volume

    // Set toggle state to ON by default (matches UI)
    const musicBtn = document.querySelector('.music-btn');
    if (musicBtn && musicBtn.classList.contains('off')) {
      this.isMuted = true;
    }

    if (!this.isMuted) {
      this.audio.play().catch(err => console.log('[Music] Autoplay blocked or failed:', err));
    }

    console.log(`[Music] Playing background track: ${randomTrack.title}`);
  },

  toggleMute(mute) {
    this.isMuted = mute;
    if (this.audio) {
      if (this.isMuted) {
        this.audio.pause();
      } else {
        this.audio.play().catch(err => console.log('[Music] Play failed:', err));
      }
    } else if (!mute) {
      // If we want to play but no audio is loaded, pick one
      this.playRandom();
    }
  }
};

// Dashboard quick action music toggle
function toggleDashboardMusic(btn) {
  if (btn.classList.contains('on')) {
    btn.classList.remove('on');
    btn.classList.add('off');
    BackgroundAudioManager.toggleMute(true);
  } else {
    btn.classList.remove('off');
    btn.classList.add('on');
    BackgroundAudioManager.toggleMute(false);
  }
}

function updateGlowIntensity(value) {
  const intensity = value / 100;
  document.documentElement.style.setProperty('--glow-opacity', intensity);
  const glowValueSpan = document.getElementById('glowValue');
  if (glowValueSpan) {
    glowValueSpan.textContent = value + '%';
  }
}

// Initialize rolling header clock
function initHeaderClock() {
  const timeElement = document.getElementById('headerTime');
  const dateElement = document.getElementById('headerDate');

  if (!timeElement || !dateElement) return;

  function updateClock() {
    const now = new Date();

    // Format time: 10:30 AM
    let hours = now.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutes = now.getMinutes().toString().padStart(2, '0');
    timeElement.textContent = `${hours}:${minutes} ${ampm}`;

    // Format date: Wed, 24 Oct
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    dateElement.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`;
  }

  updateClock();
  setInterval(updateClock, 10000); // update every 10 seconds
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderClock();
  // Pre-load music tracks
  BackgroundAudioManager.init();

  // Global listener to handle autoplay blocks - start music on first user interaction
  const startMusicOnInteraction = () => {
    if (BackgroundAudioManager.initialized && !BackgroundAudioManager.audio && !BackgroundAudioManager.isMuted) {
      console.log('[Music] Interaction detected, starting background music...');
      BackgroundAudioManager.playRandom();
    }
    // Also try to resume if audio exists but is suspended (common in some browsers)
    if (BackgroundAudioManager.audio && BackgroundAudioManager.audio.paused && !BackgroundAudioManager.isMuted) {
      BackgroundAudioManager.audio.play().catch(() => { });
    }
  };

  document.addEventListener('click', startMusicOnInteraction, { once: true });
  document.addEventListener('touchstart', startMusicOnInteraction, { once: true });
  document.addEventListener('keydown', startMusicOnInteraction, { once: true });

  // Initialize focus page stats on load
  initFocusStats();
  renderRankingList();
  setRandomQuote();
});

/* ==========================================
   FOCUS / STUDY PAGE LOGIC
   ========================================== */

const MOTIVATIONAL_QUOTES = [
  "Success is not final, failure is not fatal: it is the courage to continue that counts.",
  "The secret of getting ahead is getting started.",
  "Don't watch the clock; do what it does. Keep going.",
  "You don't have to be great to start, but you have to start to be great.",
  "The future belongs to those who believe in the beauty of their dreams.",
  "Focus on being productive instead of busy.",
  "Work hard in silence, let your success be your noise.",
  "The only place where success comes before work is in the dictionary.",
  "Believe you can and you're halfway there."
];

let pomodoroTimer = null;
const POMODORO_DURATION = 25 * 60; // 25 minutes in seconds
let timeRemaining = POMODORO_DURATION;

// Initialize user stats
function initFocusStats() {
  let coins = localStorage.getItem('focusCoins') || 0;
  let timeStr = localStorage.getItem('focusTotalTime') || '0h 0m';
  
  const coinsEl = document.getElementById('focusCoins');
  const timeEl = document.getElementById('focusTotalTime');
  
  if(coinsEl) coinsEl.textContent = coins;
  if(timeEl) timeEl.textContent = timeStr;
}

function setRandomQuote() {
  const quoteEl = document.getElementById('motivationalQuote');
  if(quoteEl) {
    const randomQuote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    quoteEl.textContent = '"' + randomQuote + '"';
  }
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeRemaining / 60).toString(); // No padding for minutes to match 0:03 format
  const seconds = (timeRemaining % 60).toString().padStart(2, '0');
  const timeStr = `${minutes}:${seconds}`;
  
  const timerText = document.getElementById('timerText');
  const lockdownTimer = document.getElementById('lockdownTimer');
  if(timerText) timerText.textContent = timeStr;
  if(lockdownTimer) lockdownTimer.textContent = timeStr;
  
  const progressCircle = document.getElementById('timerProgress');
  if (progressCircle) {
    const fraction = timeRemaining / POMODORO_DURATION;
    const circumference = 295; // 2 * pi * 47 = 295.3
    
    // Use negative offset to make the line empty clockwise from the top
    let offset = -circumference * (1 - fraction);
    if (fraction <= 0) offset = circumference; // ensure it is completely hidden
    progressCircle.style.strokeDashoffset = offset;
    
    const glowContainer = document.getElementById('timerGlowContainer');
    if (glowContainer) {
      // Rotate the orb clockwise matching the empty gap
      const degrees = (1 - fraction) * 360;
      glowContainer.style.transform = `rotate(${degrees}deg)`;
    }
  }
  
  const lockdownTicks = document.getElementById('lockdownTicks');
  if (lockdownTicks) {
    const elapsed = POMODORO_DURATION - timeRemaining;
    // Rotate 6 degrees per second (1 full rotation every 60 seconds)
    const rotation = elapsed * 6;
    lockdownTicks.style.transform = `rotate(${-rotation}deg)`;
  }

  const playPauseIcon = document.getElementById('playPauseIcon');
  if (playPauseIcon) {
    playPauseIcon.className = pomodoroTimer ? 'ph-fill ph-pause' : 'ph-fill ph-play';
  }
}

function initLockdownTicks() {
  const container = document.getElementById('lockdownTicks');
  if(!container) return;
  container.innerHTML = '';
  
  // Create 60 ticks for a full circle
  for(let i = 0; i < 60; i++) {
    const tick = document.createElement('div');
    tick.className = 'tick';
    // Every 5th tick is a main tick
    if(i % 5 === 0) tick.classList.add('main');
    
    // Rotate and push outwards to radius of 50vw
    tick.style.transform = `rotate(${i * 6}deg) translateY(-50vw)`;
    container.appendChild(tick);
  }
}

function showLockdownOverlay() {
  const overlay = document.getElementById('lockdownOverlay');
  if(overlay) overlay.classList.add('active');
  
  // Set student name
  const nameEl = document.getElementById('lockdownStudentName');
  if(nameEl) {
    const userData = JSON.parse(localStorage.getItem('userSession') || '{}');
    let firstName = 'Student';
    if(userData.studentName) {
      firstName = userData.studentName.split(' ')[0];
    }
    nameEl.textContent = firstName + '!';
  }
  
  initLockdownTicks();
}

function closeLockdownOverlay() {
  const overlay = document.getElementById('lockdownOverlay');
  if (overlay) overlay.classList.remove('active');
}

function toggleTimer() {
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer);
    pomodoroTimer = null;
    updateTimerDisplay();
  } else {
    // Show overlay to get them into deep focus mode
    showLockdownOverlay();
    
    // Start interval
    pomodoroTimer = setInterval(() => {
      timeRemaining--;
      updateTimerDisplay();
      
      if (timeRemaining <= 0) {
        completePomodoro();
      }
    }, 1000);
    updateTimerDisplay();
  }
}

function breakPomodoro() {
  if(pomodoroTimer) {
    clearInterval(pomodoroTimer);
    pomodoroTimer = null;
  }
  timeRemaining = 5 * 60; // 5 minute break
  updateTimerDisplay();
}

function completePomodoro() {
  clearInterval(pomodoroTimer);
  pomodoroTimer = null;
  timeRemaining = POMODORO_DURATION;
  updateTimerDisplay();
  
  const overlay = document.getElementById('lockdownOverlay');
  if(overlay) overlay.classList.remove('active');
  
  // Reward the user
  let currentCoins = parseInt(localStorage.getItem('focusCoins') || '0');
  currentCoins += 50; // 50 coins for a session
  localStorage.setItem('focusCoins', currentCoins);
  
  // Update time
  let currentMinsStr = localStorage.getItem('focusTotalMins') || '0';
  let totalMins = parseInt(currentMinsStr) + 25;
  localStorage.setItem('focusTotalMins', totalMins);
  
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const timeStr = `${h}h ${m}m`;
  localStorage.setItem('focusTotalTime', timeStr);
  
  initFocusStats();
  
  // Just show default alert for completion
  if(typeof showToast === 'function') {
    showToast('Focus session completed! You earned 50 coins.', 'success');
  } else {
    alert('Focus session completed! You earned 50 coins.');
  }
}

function giveUpPomodoro() {
  clearInterval(pomodoroTimer);
  pomodoroTimer = null;
  timeRemaining = POMODORO_DURATION;
  updateTimerDisplay();
  
  const overlay = document.getElementById('lockdownOverlay');
  if(overlay) overlay.classList.remove('active');
  
  if(typeof showToast === 'function') {
    showToast('Focus session cancelled. Try again later.', 'warning');
  }
}

function resetPomodoro() {
  if(pomodoroTimer) clearInterval(pomodoroTimer);
  pomodoroTimer = null;
  timeRemaining = POMODORO_DURATION;
  updateTimerDisplay();
}

function renderRankingList() {
  const rankingList = document.getElementById('rankingList');
  if (!rankingList) return;
  
  // Get current user's session data
  const userData = JSON.parse(localStorage.getItem('userSession') || '{}');
  const userName = userData.studentName || 'You';
  
  // Calculate user hours based on their stored minutes
  const totalMins = parseInt(localStorage.getItem('focusTotalMins') || '0');
  const userHours = (totalMins / 60).toFixed(1);

  // Generate some realistic dummy data
  const students = [
    { name: 'Aarav Patel', hours: 45.5 },
    { name: 'Diya Sharma', hours: 42.0 },
    { name: 'Rohan Gupta', hours: 38.5 },
    { name: 'Sneha Reddy', hours: 35.2 },
    { name: 'Kabir Singh', hours: 31.0 }
  ];
  
  // Add user to the list
  students.push({ name: userName, hours: parseFloat(userHours), isMe: true });
  
  // Sort descending
  students.sort((a, b) => b.hours - a.hours);
  
  let html = '';
  students.forEach((student, index) => {
    const pos = index + 1;
    let posHtml = pos;
    if (pos === 1) posHtml = '🥇';
    else if (pos === 2) posHtml = '🥈';
    else if (pos === 3) posHtml = '🥉';
    
    // Create initials
    const initials = student.name.split(' ').map(n => n[0]).join('').substring(0, 2);
    
    const highlight = student.isMe ? 'style="border: 1px solid var(--primary-purple); background: rgba(124, 58, 237, 0.1);"' : '';

    html += `
      <div class="rank-item" ${highlight}>
        <div class="rank-position top-${pos}">${posHtml}</div>
        <div class="rank-avatar">${initials}</div>
        <div class="rank-details">
          <div class="rank-name">${student.name} ${student.isMe ? '(You)' : ''}</div>
          <div class="rank-hours">${window.phClockIcon ? window.phClockIcon : '⏱'} ${student.hours} hours</div>
        </div>
      </div>
    `;
  });
  
  rankingList.innerHTML = html;
}
