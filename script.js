document.addEventListener('DOMContentLoaded', () => {
    const analyzeBtn = document.getElementById('analyze-btn');
    const usernameInput = document.getElementById('username-input');
    const loadingState = document.getElementById('loading-state');
    const resultsDashboard = document.getElementById('results-dashboard');

    // MOCK DATA GENERATOR
    const generateMockData = (username) => {
        const fakeScore = Math.floor(Math.random() * 40) + 15; // 15% to 55% fake
        const trustScore = 100 - fakeScore;
        const engagement = (Math.random() * 4 + 0.5).toFixed(1); // 0.5% to 4.5%
        
        const totalFollowers = Math.floor(Math.random() * 900) + 10;
        const followerUnit = Math.random() > 0.5 ? 'K' : 'M';
        
        return {
            username: username || 'unknown_user',
            displayName: username.charAt(0).toUpperCase() + username.slice(1) || 'Unknown User',
            avatar: `https://i.pravatar.cc/150?u=${encodeURIComponent(username)}`,
            totalFollowers: `${totalFollowers}${followerUnit}`,
            trustScore,
            fakeScore,
            engagement,
            suspects: Array.from({ length: 5 }).map((_, i) => {
                const isHigh = Math.random() > 0.3;
                const reasons = [
                    "Extremely low follower/following ratio (e.g. follows 5000, has 10 followers)",
                    "No profile picture & zero Instagram posts",
                    "Generic spam comments like 'Promo on @account' or emojis on recent posts",
                    "Suspicious account creation date (very recent)",
                    "Stolen or purely AI-generated profile picture"
                ];
                return {
                    handle: `bot_user_${Math.floor(Math.random() * 99999)}`,
                    avatar: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70)}`,
                    probability: isHigh ? 'High' : 'Medium',
                    reason: reasons[Math.floor(Math.random() * reasons.length)]
                };
            })
        };
    };

    const updateDashboard = (data) => {
        document.getElementById('res-avatar').src = data.avatar;
        document.getElementById('res-name').textContent = data.displayName;
        document.getElementById('res-handle').textContent = `@${data.username}`;
        document.getElementById('res-total').textContent = data.totalFollowers;
        
        document.getElementById('res-score').innerHTML = `${data.trustScore}<span class="percent">%</span>`;
        document.getElementById('res-fake').innerHTML = `${data.fakeScore}<span class="percent">%</span>`;
        document.getElementById('res-engagement').innerHTML = `${data.engagement}<span class="percent">%</span>`;
        
        // Progress bar visual updates
        // Uses a slight timeout to trigger the CSS transition
        setTimeout(() => {
            document.querySelector('.healthy-fill').style.width = `${data.trustScore}%`;
            document.querySelector('.danger-fill').style.width = `${data.fakeScore}%`;
            document.querySelector('.neutral-fill').style.width = `${Math.min(data.engagement * 10, 100)}%`;
        }, 50);

        // Populate table
        const tbody = document.getElementById('suspects-list');
        tbody.innerHTML = '';
        data.suspects.forEach(suspect => {
            const tr = document.createElement('tr');
            
            const probClass = suspect.probability === 'High' ? 'prob-high' : 'prob-medium';

            tr.innerHTML = `
                <td data-label="Account">
                    <div class="account-cell">
                        <img src="${suspect.avatar}" alt="Suspect avatar">
                        <span class="handle">@${suspect.handle}</span>
                    </div>
                </td>
                <td data-label="Probability">
                    <span class="prob-badge ${probClass}">${suspect.probability} (9${Math.floor(Math.random()*9)}%)</span>
                </td>
                <td data-label="Reason">
                    <span class="reason-text">${suspect.reason}</span>
                </td>
                <td data-label="Action">
                    <button class="action-btn" title="View Details">
                        <i data-lucide="external-link"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Re-initialize icons for newly added HTML
        if (window.lucide) {
            window.lucide.createIcons();
        }
    };

    const analyze = async () => {
        const username = usernameInput.value.trim();
        if (!username) return;
        
        // Reset progress bars and AI insights
        document.querySelector('.healthy-fill').style.width = '0%';
        document.querySelector('.danger-fill').style.width = '0%';
        document.querySelector('.neutral-fill').style.width = '0%';
        
        const aiContainer = document.getElementById('ai-insight-container');
        const aiText = document.getElementById('ai-insight-text');
        if (aiContainer) aiContainer.classList.add('hidden');

        resultsDashboard.classList.add('hidden');
        loadingState.classList.remove('hidden');
        
        try {
            // deterministic simulation
            const isProbablyReal = username.length >= 4 && !/[\d]{3,}/.test(username);
            const followers = isProbablyReal ? (Math.floor(Math.random() * 15000) + 2000) : (Math.floor(Math.random() * 300) + 10);
            const isVerified = isProbablyReal && (username.length < 8 && Math.random() > 0.6);

            const features = {
                username: username,
                full_name: username.charAt(0).toUpperCase() + username.slice(1),
                followers_count: followers,
                following_count: isProbablyReal ? (Math.floor(Math.random() * 800) + 100) : (Math.floor(Math.random() * 4000) + 1000),
                posts_count: isProbablyReal ? (Math.floor(Math.random() * 120) + 15) : Math.floor(Math.random() * 3),
                is_private: false,
                is_verified: isVerified,
                has_profile_picture: isProbablyReal || Math.random() > 0.5,
                biography_length: isProbablyReal ? 45 : 4,
                external_url_present: isProbablyReal || Math.random() > 0.8,
                account_age: isProbablyReal ? 850 : 12,
                average_likes: isProbablyReal ? Math.floor(followers * 0.04) : Math.floor(Math.random() * 5),
                average_comments: isProbablyReal ? Math.floor(followers * 0.005) : 0
            };
            
            const res = await fetch('http://127.0.0.1:5000/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(features)
            });
            
            if (res.ok) {
                const data = await res.json();
                updateStatus(true);
                
                // Calculate Trust/Fake scores
                const prob = data.fake_probability || 0;
                const trustScore = data.status === "Uncertain" ? 50 : Math.round((1 - prob) * 100);
                const fakeScore = data.status === "Uncertain" ? 0 : Math.round(prob * 100);
                
                const resultData = {
                    username: data.username,
                    displayName: data.username.charAt(0).toUpperCase() + username.slice(1),
                    avatar: `https://i.pravatar.cc/150?u=${encodeURIComponent(username)}`,
                    totalFollowers: features.followers_count >= 1000 ? (features.followers_count / 1000).toFixed(1) + 'K' : features.followers_count,
                    trustScore: trustScore,
                    fakeScore: fakeScore,
                    engagement: (((features.average_likes + features.average_comments) / Math.max(features.followers_count, 1)) * 100).toFixed(1),
                    status: data.status,
                    reason: data.reason || (data.ai_insight ? "AI Analysis successful" : "Processed via detection engine.")
                };
                
                if (data.ai_insight) {
                    if (aiContainer && aiText) {
                        aiContainer.classList.remove('hidden');
                        try {
                            const parsedAi = JSON.parse(data.ai_insight);
                            aiText.textContent = parsedAi.insight || data.ai_insight;
                            resultData.reason = parsedAi.insight || resultData.reason;
                        } catch(e) { 
                            aiText.textContent = data.ai_insight;
                            resultData.reason = data.ai_insight; 
                        }
                    }
                }
                
                updateDashboard(resultData);
            } else {
                throw new Error("API Error");
            }
        } catch (err) {
            console.warn("Backend unavailable, using fallback mock.", err);
            updateStatus(false);
            const mockData = generateMockData(username);
            updateDashboard(mockData);
        }

        loadingState.classList.add('hidden');
        resultsDashboard.classList.remove('hidden');
        
        setTimeout(() => {
            resultsDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    // Helper for Engagement Calculation
    function max(a, b) { return a > b ? a : b; }

    // --- Navigation Logic ---
    const backBtn = document.getElementById('back-to-search');
    const heroSection = document.querySelector('.hero');

    backBtn.addEventListener('click', () => {
        resultsDashboard.classList.add('hidden');
        heroSection.classList.remove('hidden');
        usernameInput.value = '';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    analyzeBtn.addEventListener('click', async () => {
        await analyze();
    });

    // Backend Status Helper
    const updateStatus = (isOnline) => {
        const statusEl = document.getElementById('backend-status');
        if (!statusEl) return;
        const dot = statusEl.querySelector('.status-dot');
        const text = statusEl.querySelector('span');
        
        if (isOnline) {
            dot.className = 'status-dot online';
            text.textContent = 'Backend Online';
        } else {
            dot.className = 'status-dot offline';
            text.textContent = 'Backend Offline';
        }
    };

    // Initial Backend Check
    fetch('http://127.0.0.1:5000/api/analyze', { method: 'OPTIONS' })
        .then(() => updateStatus(true))
        .catch(() => updateStatus(false));

    // Handle Logout
    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
        logoutLink.addEventListener('click', () => {
            localStorage.removeItem('user');
        });
    }

    usernameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') analyze();
    });
});
