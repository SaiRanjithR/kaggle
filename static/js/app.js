document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allUpdates = [];
    let currentFilter = 'all';
    let searchQuery = '';
    let selectedUpdate = null;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const syncStatus = document.getElementById('sync-status');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    
    // Stats Elements
    const statTotal = document.getElementById('stat-total');
    const statFeatures = document.getElementById('stat-features');
    const statIssues = document.getElementById('stat-issues');
    const statOthers = document.getElementById('stat-others');

    // Filter/Search Elements
    const searchInput = document.getElementById('search-input');
    const filterTagsContainer = document.getElementById('filter-tags');

    // States containers
    const loadingState = document.getElementById('loading-state');
    const emptyState = document.getElementById('empty-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const updatesGrid = document.getElementById('updates-grid');
    const retryBtn = document.getElementById('retry-btn');

    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const modalRefType = document.getElementById('modal-ref-type');
    const modalRefDate = document.getElementById('modal-ref-date');
    const modalRefText = document.getElementById('modal-ref-text');
    const charCounter = document.getElementById('char-counter');
    const progressCircle = document.getElementById('progress-ring-circle');
    const postXBtn = document.getElementById('post-x-btn');
    
    // Toast Element
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Progress Ring configurations
    const circleRadius = 14;
    const circleCircumference = 2 * Math.PI * circleRadius; // ~87.96
    progressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    progressCircle.style.strokeDashoffset = circleCircumference;

    // Fetch Release Notes
    async function fetchUpdates() {
        showLoading(true);
        setError(false);
        setEmpty(false);

        try {
            const response = await fetch('/api/updates');
            const data = await response.json();

            if (data.success && data.updates) {
                allUpdates = data.updates;
                updateStats(allUpdates);
                renderUpdates();
                
                // Update Last Sync Time
                const now = new Date();
                lastUpdatedTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                
                // Status indicator success
                syncStatus.textContent = "Synced";
                document.querySelector('.status-indicator').style.borderColor = 'rgba(16, 185, 129, 0.15)';
                document.querySelector('.status-indicator').style.color = '#34d399';
                document.querySelector('.pulse-dot').style.backgroundColor = '#10b981';
            } else {
                throw new Error(data.error || "Unknown server error");
            }
        } catch (error) {
            console.error("Failed to fetch release notes:", error);
            setError(true, error.message || "Failed to establish connection to feed server.");
            syncStatus.textContent = "Offline";
            document.querySelector('.status-indicator').style.borderColor = 'rgba(239, 68, 68, 0.15)';
            document.querySelector('.status-indicator').style.color = '#f87171';
            document.querySelector('.pulse-dot').style.backgroundColor = '#ef4444';
        } finally {
            showLoading(false);
        }
    }

    // Helper functions for UI States
    function showLoading(isLoading) {
        if (isLoading) {
            loadingState.classList.remove('hidden');
            updatesGrid.classList.add('hidden');
            refreshBtn.disabled = true;
            refreshIcon.classList.add('spinning');
        } else {
            loadingState.classList.add('hidden');
            refreshBtn.disabled = false;
            refreshIcon.classList.remove('spinning');
        }
    }

    function setError(isError, msg = "") {
        if (isError) {
            errorState.classList.remove('hidden');
            updatesGrid.classList.add('hidden');
            if (msg) errorMessage.textContent = msg;
        } else {
            errorState.classList.add('hidden');
        }
    }

    function setEmpty(isEmpty) {
        if (isEmpty) {
            emptyState.classList.remove('hidden');
            updatesGrid.classList.add('hidden');
        } else {
            emptyState.classList.add('hidden');
            updatesGrid.classList.remove('hidden');
        }
    }

    // Calculate Statistics
    function updateStats(updates) {
        const total = updates.length;
        const features = updates.filter(u => u.type === 'Feature').length;
        const issues = updates.filter(u => u.type === 'Issue').length;
        const others = total - (features + issues);

        statTotal.textContent = total;
        statFeatures.textContent = features;
        statIssues.textContent = issues;
        statOthers.textContent = others;
    }

    // Render cards to grid
    function renderUpdates() {
        updatesGrid.innerHTML = '';
        
        // Apply Filters
        const filtered = allUpdates.filter(update => {
            // Filter by category
            let categoryMatch = false;
            if (currentFilter === 'all') {
                categoryMatch = true;
            } else if (currentFilter === 'Other') {
                categoryMatch = !['Feature', 'Issue', 'Deprecated'].includes(update.type);
            } else {
                categoryMatch = update.type === currentFilter;
            }

            // Filter by search query
            const searchLower = searchQuery.toLowerCase();
            const textMatch = update.text.toLowerCase().includes(searchLower) || 
                              update.type.toLowerCase().includes(searchLower) ||
                              update.date.toLowerCase().includes(searchLower);

            return categoryMatch && textMatch;
        });

        if (filtered.length === 0) {
            setEmpty(true);
            return;
        }

        setEmpty(false);
        updatesGrid.classList.remove('hidden');

        filtered.forEach(update => {
            const card = document.createElement('div');
            card.className = `update-card card-${update.type || 'Other'}`;
            
            // Format type for safe css class
            const safeType = ['Feature', 'Issue', 'Deprecated'].includes(update.type) ? update.type : 'Other';

            card.innerHTML = `
                <div class="card-header">
                    <div class="badge-date-group">
                        <span class="badge badge-${safeType}">${update.type}</span>
                        <span class="card-date">${update.date}</span>
                    </div>
                    <a href="${update.link}" target="_blank" rel="noopener" class="card-external-link" title="Open Google Release Notes page">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                            <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>
                        </svg>
                    </a>
                </div>
                <div class="card-body">
                    ${update.html}
                </div>
                <div class="card-footer">
                    <button class="btn-tweet" data-id="${update.id}">
                        <svg viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                        <span>Tweet Update</span>
                    </button>
                </div>
            `;
            updatesGrid.appendChild(card);
        });

        // Add Event Listeners for Tweet Buttons
        document.querySelectorAll('.btn-tweet').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                const update = allUpdates.find(u => u.id === id);
                if (update) openTweetModal(update);
            });
        });
    }

    // Modal Operations
    function openTweetModal(update) {
        selectedUpdate = update;
        
        // Render reference section
        modalRefType.textContent = update.type;
        modalRefType.className = `ref-badge badge-${['Feature', 'Issue', 'Deprecated'].includes(update.type) ? update.type : 'Other'}`;
        modalRefDate.textContent = update.date;
        modalRefText.textContent = update.text;

        // Generate auto draft content
        // Tweet format: [BigQuery] Feature (June 15, 2026): Gemini Cloud Assist is here to optimize your queries... https://gcp-link #BigQuery #GoogleCloud
        const prefix = `[BigQuery] ${update.type} (${update.date}): `;
        const hashtags = ` #BigQuery #GoogleCloud #GCP`;
        const link = `\n\n${update.link}`;
        
        // Compute remaining space for the description
        const overheadLength = prefix.length + hashtags.length + link.length;
        const maxDescLength = 280 - overheadLength;
        
        let desc = update.text;
        if (desc.length > maxDescLength) {
            desc = desc.substring(0, maxDescLength - 3) + '...';
        }
        
        const fullDraft = `${prefix}${desc}${link}${hashtags}`;
        
        tweetTextarea.value = fullDraft;
        updateTweetCounter();
        
        // Show modal
        tweetModal.classList.remove('hidden');
        
        // Focus textarea
        setTimeout(() => {
            tweetTextarea.focus();
            // Move cursor to end of text
            tweetTextarea.selectionStart = tweetTextarea.selectionEnd = tweetTextarea.value.length;
        }, 100);
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
        selectedUpdate = null;
        tweetTextarea.value = '';
    }

    function updateTweetCounter() {
        const text = tweetTextarea.value;
        const length = text.length;
        const remaining = 280 - length;

        charCounter.textContent = remaining;

        // Handle styling and progress ring
        if (remaining < 0) {
            charCounter.className = 'char-count danger';
            progressCircle.style.stroke = '#f87171'; // Red
            postXBtn.disabled = true;
        } else if (remaining <= 20) {
            charCounter.className = 'char-count warning';
            progressCircle.style.stroke = '#fbbf24'; // Yellow
            postXBtn.disabled = false;
        } else {
            charCounter.className = 'char-count';
            progressCircle.style.stroke = '#1d9bf0'; // X/Twitter Blue
            postXBtn.disabled = false;
        }

        // Circular progress calculation
        // Ensure ratio is clamped between 0 and 1
        const ratio = Math.max(0, Math.min(1, length / 280));
        const offset = circleCircumference - (ratio * circleCircumference);
        progressCircle.style.strokeDashoffset = offset;
    }

    function showToast(message) {
        toastMessage.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // Share / Tweet functionality
    function postOnX() {
        const text = tweetTextarea.value;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        
        showToast("Opening X post composer...");
        
        // Open Twitter Web Intent
        window.open(tweetUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    }

    // Bind Event Listeners
    refreshBtn.addEventListener('click', fetchUpdates);
    retryBtn.addEventListener('click', fetchUpdates);
    closeModalBtn.addEventListener('click', closeTweetModal);
    
    // Close modal on clicking overlay background
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    tweetTextarea.addEventListener('input', updateTweetCounter);
    postXBtn.addEventListener('click', postOnX);

    // Search bar event listener
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderUpdates();
    });

    // Filtering tabs event listener
    filterTagsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            // Remove active class from all buttons
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            e.target.classList.add('active');
            
            currentFilter = e.target.getAttribute('data-filter');
            renderUpdates();
        }
    });

    // Trigger Initial Load
    fetchUpdates();
});
