    // --- State Management ---
    let profiles = [];
    let filteredProfiles = [];
    let currentVersion = 'all';
    let currentLeft = null;
    let currentRight = null;
    let userVotes = JSON.parse(localStorage.getItem('auraMash_votes')) || {};
    let totalMashes = parseInt(localStorage.getItem('auraMash_totalMashes')) || 0;
    let userProfile = null;

    const logoImg = document.querySelector('.app-logo');
    const navLinks = document.querySelectorAll('.nav-link[data-view]');
    const versionTitle = document.getElementById('versionTitle');
    
    const totalMashesDisplay = document.getElementById('totalMashesCount');
    const heroSection = document.getElementById('heroSection');
    const aboutSection = document.getElementById('aboutSection');
    const leaderboardSection = document.getElementById('leaderboardSection');
    const gridView = document.getElementById('gridView');
    
    const leftCard = document.getElementById('leftCard');
    const rightCard = document.getElementById('rightCard');
    const leftHandle = document.getElementById('leftHandle');
    const rightHandle = document.getElementById('rightHandle');
    const leaderboardTableBody = document.getElementById('leaderboardTableBody');
    
    const profileModal = document.getElementById('profileModal');
    const modalBody = document.getElementById('modalBody');
    const closeModal = document.querySelector('.close-modal');
    const toast = document.getElementById('toast');
    const scrollBtn = document.getElementById('scrollToLeaderboard');
    const uploadBtn = document.getElementById('uploadBtn');
    const imageUpload = document.getElementById('imageUpload');

    // --- Initialization ---
    async function init() {
        try {
            const response = await fetch('data.json');
            profiles = await response.json();
            
            // Sync votes
            profiles.forEach(p => {
                if (userVotes[p.id]) p.votes = userVotes[p.id];
            });

            filteredProfiles = [...profiles];
            totalMashesDisplay.textContent = totalMashes;
            
            setupNav();
            loadNextMatch();
            renderLeaderboardTable();
        } catch (error) {
            console.error('Error loading profiles:', error);
            showToast('Failed to load profiles.');
        }
    }

    function setupNav() {
        navLinks.forEach(link => {
            link.onclick = (e) => {
                e.preventDefault();
                const view = link.dataset.view;
                const version = link.dataset.version;

                // Update active link
                navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                if (view === 'about') {
                    switchView('about');
                } else if (view === 'hero') {
                    currentVersion = version;
                    updateVersion();
                    switchView('hero');
                }
            };
        });
    }

    function updateVersion() {
        if (currentVersion === 'all') {
            filteredProfiles = [...profiles];
            versionTitle.textContent = "Who has more vibe? Click to Choose.";
        } else {
            filteredProfiles = profiles.filter(p => p.category === currentVersion);
            const titleMap = {
                'YouTuber': 'Who is the ultimate YouTuber?',
                'Actor': 'Who is the biggest Movie Star?',
                'Sports': 'Who is the greatest Athlete?'
            };
            versionTitle.textContent = titleMap[currentVersion] || "Who has more aura?";
        }
        loadNextMatch();
        renderLeaderboardTable();
    }

    function switchView(viewName) {
        const sections = {
            'about': aboutSection,
            'hero': heroSection,
            'leaderboard': leaderboardSection,
            'grid': gridView
        };

        // Hide all
        Object.values(sections).forEach(s => {
            if (s) s.classList.add('hidden');
        });

        // Show specific
        if (viewName === 'hero') {
            heroSection.classList.remove('hidden');
            leaderboardSection.classList.remove('hidden');
            // Remove hidden from comparison container specifically
            document.getElementById('comparisonView').classList.remove('hidden');
        } else if (sections[viewName]) {
            sections[viewName].classList.remove('hidden');
        }
    }

    // --- Comparison Logic ---
    function loadNextMatch() {
        let currentPool = [...filteredProfiles];
        if (userProfile && Math.random() > 0.5) { // 50% chance to include user
            currentPool.push(userProfile);
        }

        if (currentPool.length < 2) {
            leftCard.innerHTML = '<div class="card-loader">Not enough profiles</div>';
            rightCard.innerHTML = '<div class="card-loader">Not enough profiles</div>';
            return;
        }

        leftCard.classList.remove('winner');
        rightCard.classList.remove('winner');
        
        let leftIdx = Math.floor(Math.random() * currentPool.length);
        let rightIdx;
        do {
            rightIdx = Math.floor(Math.random() * currentPool.length);
        } while (leftIdx === rightIdx);

        currentLeft = currentPool[leftIdx];
        currentRight = currentPool[rightIdx];

        leftCard.innerHTML = `<img src="${currentLeft.image}" alt="${currentLeft.name}" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=${currentLeft.name}'">`;
        rightCard.innerHTML = `<img src="${currentRight.image}" alt="${currentRight.name}" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=${currentRight.name}'">`;
        
        leftHandle.textContent = `@${currentLeft.name.toLowerCase().replace(/\s+/g, '_')}`;
        rightHandle.textContent = `@${currentRight.name.toLowerCase().replace(/\s+/g, '_')}`;

        leftCard.onclick = () => handleVote(currentLeft.id, leftCard);
        rightCard.onclick = () => handleVote(currentRight.id, rightCard);
    }

    function handleVote(votedId, winningElement) {
        const winner = votedId === 999 ? userProfile : profiles.find(p => p.id === votedId);
        if (!winner) return; // Safety check
        
        winner.votes++;
        totalMashes++;

        if (votedId !== 999) { // Don't save user votes to localStorage
            userVotes[votedId] = winner.votes;
            localStorage.setItem('auraMash_votes', JSON.stringify(userVotes));
        }

        localStorage.setItem('auraMash_totalMashes', totalMashes);

        totalMashesDisplay.textContent = totalMashes;
        winningElement.classList.add('winner');
        
        showToast(`+1 AURA for ${winner.name}`);

        setTimeout(() => {
            loadNextMatch();
            renderLeaderboardTable();
        }, 800);
    }

    // --- Leaderboard Rendering ---
    function renderLeaderboardTable() {
        // Ensure we always have profiles to show
        const source = filteredProfiles.length > 0 ? filteredProfiles : profiles;
        const sorted = [...source].sort((a, b) => b.votes - a.votes);
        
        leaderboardTableBody.innerHTML = sorted.map((p, index) => `
            <tr onclick="showProfileDetail(${p.id})">
                <td style="font-size: 1.5rem; font-weight: 900;">${index + 1}</td>
                <td><img src="${p.image}" class="table-pfp" alt="${p.name}" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=${p.name}'"></td>
                <td style="text-align: left;">
                    <a href="#" style="color: white; text-decoration: underline; font-weight: 800;">@${p.name.toLowerCase().replace(/\s+/g, '')}</a>
                </td>
                <td class="highlight">${(1000 + p.votes * 10).toFixed(2)}</td>
                <td>${p.votes}</td>
            </tr>
        `).join('');
    }

    // --- Modal ---
    window.showProfileDetail = function(id) {
        const p = profiles.find(x => x.id === id);
        if (!p) return;

        modalBody.innerHTML = `
            <div style="text-align: center; padding: 1rem;">
                <div class="profile-frame" style="margin: 2rem auto; width: 150px; height: 150px; border-width: 6px;">
                    <img src="${p.image}" alt="${p.name}" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=${p.name}'">
                </div>
                <h2 style="font-size: 2rem; font-weight: 900; text-transform: uppercase;">${p.name}</h2>
                <p style="color: var(--primary-neon); font-weight: 700; letter-spacing: 0.1em; margin-bottom: 1rem;">${p.category}</p>
                <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 16px; margin: 1rem 0;">
                    <div style="font-size: 0.9rem; color: var(--text-muted); text-transform: uppercase;">Aura Check Rating</div>
                    <div style="font-size: 2.5rem; font-weight: 900; color: white;">${(1000 + p.votes * 10).toFixed(2)}</div>
                </div>
                <button class="nav-link active" style="margin-top: 1rem; cursor: pointer; border: none; width: 100%;" onclick="shareProfile('${p.name}', ${p.votes})">SHARE AURA</button>
            </div>
        `;
        profileModal.style.display = 'block';
    }

    closeModal.onclick = () => profileModal.style.display = 'none';
    window.onclick = (e) => { if (e.target === profileModal) profileModal.style.display = 'none'; }

    // --- Actions ---
    if (logoImg) {
        logoImg.onclick = () => window.location.reload();
    }

    if (scrollBtn) {
        scrollBtn.onclick = () => {
            leaderboardSection.scrollIntoView({ behavior: 'smooth' });
        };
    }

    uploadBtn.onclick = () => imageUpload.click();
    imageUpload.onchange = handleImageUpload;

    window.shareProfile = function(name, votes) {
        const text = `Check out ${name}'s aura on AuraMash! Score: ${(1000 + votes * 10).toFixed(2)}`;
        navigator.clipboard.writeText(text);
        showToast('AURA COPIED TO CLIPBOARD');
    }

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 2000);
    }

    function handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            userProfile = {
                id: 999, // Special ID for the user
                name: "You",
                image: e.target.result,
                category: "User",
                votes: 0
            };
            showToast('Your photo is ready! You are now in the mash.');
            loadNextMatch(); // Refresh the match to include the user
        };
        reader.readAsDataURL(file);
    }

   init();
