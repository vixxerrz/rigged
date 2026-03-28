let electionData = {};
let charts = {};

// Load election data
async function loadElectionData() {
    try {
        const response = await fetch('detailed_election_data.json');
        electionData = await response.json();
        initializeTabs();
        renderOverallScores();
        renderRawVotes();
    } catch (error) {
        console.error('Error loading election data:', error);
    }
}

// Initialize tabs
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabName = button.getAttribute('onclick').match(/'([^']+)'/)[1];
            showTab(tabName);
        });
    });
}

// Show specific tab
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-button').forEach(button => {
        button.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Add active class to clicked button
    event.target.classList.add('active');
}

// Render overall scores with pie charts
function renderOverallScores() {
    const postsGrid = document.getElementById('posts-grid');
    postsGrid.innerHTML = '';
    
    electionData.posts.forEach((post, index) => {
        const postCard = createPostCard(post, index);
        postsGrid.appendChild(postCard);
    });
}

// Create candidate item with star for selected candidates
function createCandidateItem(candidate, postName, isSelected) {
    const candidateItem = document.createElement('div');
    candidateItem.className = 'candidate-item';
    candidateItem.onclick = () => showCandidateModal(candidate, postName);
    
    const name = document.createElement('span');
    name.className = 'candidate-name';
    name.textContent = isSelected ? `★ ${candidate.name}` : candidate.name;
    
    const score = document.createElement('span');
    score.className = 'candidate-score';
    score.textContent = candidate.total_score.toFixed(1);
    
    candidateItem.appendChild(name);
    candidateItem.appendChild(score);
    return candidateItem;
}

// Toggle expand/collapse for candidate list
function toggleExpand(button, candidates, postName, container) {
    if (button.classList.contains('expanded')) {
        // Collapse
        button.classList.remove('expanded');
        button.innerHTML = `📋 Show ${candidates.length} more candidates`;
        
        // Remove expanded candidates
        const expandedItems = container.querySelectorAll('.expanded-candidate');
        expandedItems.forEach(item => item.remove());
    } else {
        // Expand
        button.classList.add('expanded');
        button.innerHTML = '📕 Show less';
        
        // Add expanded candidates
        candidates.forEach(candidate => {
            const candidateItem = createCandidateItem(candidate, postName, false);
            candidateItem.classList.add('expanded-candidate');
            container.insertBefore(candidateItem, button);
        });
    }
}
// Create post card for overall scores
function createPostCard(post, index) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.style.animationDelay = `${index * 0.1}s`;
    
    const title = document.createElement('h3');
    title.className = 'post-title';
    title.textContent = post.name;
    card.appendChild(title);
    
    // Chart container
    const chartContainer = document.createElement('div');
    chartContainer.className = 'chart-container';
    const canvas = document.createElement('canvas');
    canvas.id = `chart-${post.name.replace(/\s+/g, '-')}`;
    chartContainer.appendChild(canvas);
    card.appendChild(chartContainer);
    
    // Candidate list - initially show only selected candidates
    const candidateList = document.createElement('div');
    candidateList.className = 'candidate-list';
    
    // Separate selected and non-selected candidates
    const selectedCandidates = post.candidates.filter(c => c.status === 'Selected');
    const otherCandidates = post.candidates.filter(c => c.status !== 'Selected');
    
    // Show selected candidates first
    selectedCandidates.forEach(candidate => {
        const candidateItem = createCandidateItem(candidate, post.name, true);
        candidateList.appendChild(candidateItem);
    });
    
    // Add expand button if there are non-selected candidates
    if (otherCandidates.length > 0) {
        const expandButton = document.createElement('div');
        expandButton.className = 'expand-button';
        expandButton.innerHTML = `📋 Show ${otherCandidates.length} more candidates`;
        expandButton.onclick = () => toggleExpand(expandButton, otherCandidates, post.name, candidateList);
        candidateList.appendChild(expandButton);
    }
    
    card.appendChild(candidateList);
    
    // Create pie chart
    setTimeout(() => {
        createPieChart(canvas.id, post);
    }, 100);
    
    return card;
}

// Create pie chart for a post
function createPieChart(canvasId, post) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }
    
    // Add stars to selected candidates in labels
    const labels = post.candidates.map(c => 
        c.status === 'Selected' ? `★ ${c.name}` : c.name
    );
    
    const chartData = {
        labels: labels,
        datasets: [{
            data: post.candidates.map(c => c.total_score),
            backgroundColor: [
                '#0393D3',
                '#0277BD',
                '#01579B',
                '#01437D',
                '#01305F',
                '#4FC3F7',
                '#29B6F6',
                '#03A9F4',
                '#039BE5',
                '#0288D1'
            ],
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 2
        }]
    };
    
    const config = {
        type: 'pie',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value.toFixed(1)} (${percentage}%)`;
                        }
                    }
                }
            },
            onClick: (event, elements) => {
                if (elements.length > 0) {
                    const index = elements[0].index;
                    const candidate = post.candidates[index];
                    showCandidateModal(candidate, post.name);
                }
            }
        }
    };
    
    charts[canvasId] = new Chart(ctx, config);
}

// Render raw votes
function renderRawVotes() {
    const votesGrid = document.getElementById('votes-grid');
    votesGrid.innerHTML = '';
    
    Object.entries(electionData.raw_votes).forEach(([postName, candidates], index) => {
        const postCard = createVoteCard(postName, candidates, index);
        votesGrid.appendChild(postCard);
    });
}

// Create vote card for raw votes
function createVoteCard(postName, candidates, index) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.style.animationDelay = `${index * 0.1}s`;
    
    const title = document.createElement('h3');
    title.className = 'post-title';
    title.textContent = postName;
    card.appendChild(title);
    
    // Chart container
    const chartContainer = document.createElement('div');
    chartContainer.className = 'chart-container';
    const canvas = document.createElement('canvas');
    canvas.id = `vote-chart-${postName.replace(/\s+/g, '-')}`;
    chartContainer.appendChild(canvas);
    card.appendChild(chartContainer);
    
    // Candidate list - initially show only selected candidates
    const candidateList = document.createElement('div');
    candidateList.className = 'candidate-list';
    
    // Get the full candidate data from posts to check selection status
    const postData = electionData.posts.find(p => p.name === postName);
    if (postData) {
        // Calculate total votes for this post
        const totalVotesInPost = candidates.reduce((sum, c) => sum + c.votes, 0);
        
        const selectedCandidates = postData.candidates.filter(c => c.status === 'Selected');
        const otherCandidates = postData.candidates.filter(c => c.status !== 'Selected');
        
        // Show selected candidates first
        selectedCandidates.forEach(candidate => {
            const candidateItem = createVoteCandidateItem(candidate, postName, true, totalVotesInPost);
            candidateList.appendChild(candidateItem);
        });
        
        // Add expand button if there are non-selected candidates
        if (otherCandidates.length > 0) {
            const expandButton = document.createElement('div');
            expandButton.className = 'expand-button';
            expandButton.innerHTML = `📋 Show ${otherCandidates.length} more candidates`;
            expandButton.onclick = () => toggleVoteExpand(expandButton, otherCandidates, postName, candidateList, totalVotesInPost);
            candidateList.appendChild(expandButton);
        }
    }
    
    card.appendChild(candidateList);
    
    // Create pie chart
    setTimeout(() => {
        createVoteChart(canvas.id, postName, candidates);
    }, 100);
    
    return card;
}

// Create vote candidate item with star for selected candidates
function createVoteCandidateItem(candidate, postName, isSelected, totalVotesInPost) {
    const candidateItem = document.createElement('div');
    candidateItem.className = 'candidate-item';
    candidateItem.onclick = () => showVoteText(candidate, postName);
    
    const name = document.createElement('span');
    name.className = 'candidate-name';
    name.textContent = isSelected ? `★ ${candidate.name}` : candidate.name;
    
    const votes = document.createElement('span');
    votes.className = 'candidate-score';
    // Calculate percentage within this specific post
    const percentageInPost = totalVotesInPost > 0 ? Math.round((candidate.votes / totalVotesInPost) * 100) : 0;
    votes.textContent = `${percentageInPost}%`;
    
    candidateItem.appendChild(name);
    candidateItem.appendChild(votes);
    return candidateItem;
}

// Toggle expand/collapse for vote candidate list
function toggleVoteExpand(button, candidates, postName, container, totalVotesInPost) {
    if (button.classList.contains('expanded')) {
        // Collapse
        button.classList.remove('expanded');
        button.innerHTML = `📋 Show ${candidates.length} more candidates`;
        
        // Remove expanded candidates
        const expandedItems = container.querySelectorAll('.expanded-candidate');
        expandedItems.forEach(item => item.remove());
    } else {
        // Expand
        button.classList.add('expanded');
        button.innerHTML = '📕 Show less';
        
        // Add expanded candidates
        candidates.forEach(candidate => {
            const candidateItem = createVoteCandidateItem(candidate, postName, false, totalVotesInPost);
            candidateItem.classList.add('expanded-candidate');
            container.insertBefore(candidateItem, button);
        });
    }
}

// Create pie chart for votes
function createVoteChart(canvasId, postName, candidates) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    
    // Destroy existing chart if it exists
    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }
    
    // Get the full candidate data to check selection status
    const postData = electionData.posts.find(p => p.name === postName);
    const labels = candidates.map(c => {
        const fullCandidate = postData?.candidates.find(pc => pc.name === c.name);
        return fullCandidate?.status === 'Selected' ? `★ ${c.name}` : c.name;
    });
    
    const chartData = {
        labels: labels,
        datasets: [{
            data: candidates.map(c => c.votes),
            backgroundColor: [
                '#0393D3',
                '#0277BD',
                '#01579B',
                '#01437D',
                '#01305F',
                '#4FC3F7',
                '#29B6F6',
                '#03A9F4',
                '#039BE5',
                '#0288D1'
            ],
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 2
        }]
    };
    
    const config = {
        type: 'pie',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                            return `${label}: ${value} votes (${percentage}%)`;
                        }
                    }
                }
            },
            onClick: (event, elements) => {
                if (elements.length > 0) {
                    const index = elements[0].index;
                    const candidateName = candidates[index].name;
                    const fullCandidate = postData?.candidates.find(pc => pc.name === candidateName);
                    if (fullCandidate) {
                        showVoteText(fullCandidate, postName);
                    }
                }
            }
        }
    };
    
    charts[canvasId] = new Chart(ctx, config);
}

// Show candidate modal with detailed scores
function showCandidateModal(candidate, postName) {
    try {
        const modal = document.getElementById('scoreModal');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        
        if (!modal || !modalTitle || !modalBody) {
            console.error('Modal elements not found');
            return;
        }
        
        modalTitle.textContent = candidate.name;
        
        modalBody.innerHTML = `
            <div class="detail-item">
                <span class="detail-label">Post:</span>
                <span class="detail-value">${postName}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Class:</span>
                <span class="detail-value">${candidate.class || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Academic Score:</span>
                <span class="detail-value">${candidate.academic_score}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Academic %:</span>
                <span class="detail-value">${candidate.academic_percentage}%</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">CCA Score:</span>
                <span class="detail-value">${candidate.cca_score}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">CCA %:</span>
                <span class="detail-value">${candidate.cca_percentage}%</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Votes:</span>
                <span class="detail-value">${candidate.votes}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Vote %:</span>
                <span class="detail-value">${candidate.vote_percentage}%</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Total Score:</span>
                <span class="detail-value">${candidate.total_score.toFixed(1)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Rank:</span>
                <span class="detail-value">${candidate.rank}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Status:</span>
                <span class="detail-value">${candidate.status || 'N/A'}</span>
            </div>
        `;
        
        modal.classList.add('open');
        console.log('Modal displayed successfully');
    } catch (error) {
        console.error('Error showing modal:', error);
        alert(`Error showing modal: ${error.message}`);
    }
}

// Show vote text with detailed information (modal instead of text)
function showVoteText(candidate, postName) {
    const modal = document.getElementById('scoreModal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    
    modalTitle.textContent = candidate.name;
    
    modalBody.innerHTML = `
        <div class="detail-item">
            <span class="detail-label">Post:</span>
            <span class="detail-value">${postName}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Class:</span>
            <span class="detail-value">${candidate.class || 'N/A'}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Academic Score:</span>
            <span class="detail-value">${candidate.academic_score || 'N/A'}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Academic %:</span>
            <span class="detail-value">${candidate.academic_percentage}%</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">CCA Score:</span>
            <span class="detail-value">${candidate.cca_score || 'N/A'}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">CCA %:</span>
            <span class="detail-value">${candidate.cca_percentage}%</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Votes:</span>
            <span class="detail-value">${candidate.votes}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Vote %:</span>
            <span class="detail-value">${candidate.vote_percentage || 'N/A'}%</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Total Score:</span>
            <span class="detail-value">${candidate.total_score || 'N/A'}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Rank:</span>
            <span class="detail-value">${candidate.rank || 'N/A'}</span>
        </div>
        <div class="detail-item">
            <span class="detail-label">Status:</span>
            <span class="detail-value">${candidate.status || 'N/A'}</span>
        </div>
    `;
    
    modal.classList.add('open');
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Ensure body scroll is enabled on page load
    document.body.style.overflow = 'auto';
    
    // Load election data
    loadElectionData();
});

// Simple modal close function
function closeModal() {
    const modal = document.getElementById('scoreModal');
    if (modal) {
        modal.classList.remove('open');
    }
}

// Close vote text function
function closeVoteText() {
    const voteText = document.getElementById('voteText');
    if (voteText) {
        voteText.style.display = 'none';
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('scoreModal');
    if (event.target === modal) {
        modal.classList.remove('open');
    }
}
