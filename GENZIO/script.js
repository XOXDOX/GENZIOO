document.addEventListener('DOMContentLoaded', () => {
    const state = {
        articles: JSON.parse(localStorage.getItem('genzio_articles')) || [],
        currentUser: JSON.parse(localStorage.getItem('genzio_user')) || {
            name: 'Kamu',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
            id: 'current-user'
        },
        following: JSON.parse(localStorage.getItem('genzio_following')) || [],
        theme: localStorage.getItem('genzio_theme') || 'light',
        savedIds: JSON.parse(localStorage.getItem('genzio_saved')) || [],
        view: 'home',
        searchTerm: ''
    };

    const themeToggle = document.getElementById('theme-toggle');
    const createBtn = document.getElementById('create-btn');
    const createModal = document.getElementById('create-modal');
    const closeModal = document.querySelector('.close-modal');
    const submitPostBtn = document.getElementById('submit-post');
    const articlesContainer = document.getElementById('articles-container');
    const postImageInput = document.getElementById('post-image');
    const imagePreview = document.getElementById('image-preview');
    const followersCount = document.getElementById('followers-count');
    const followingCount = document.getElementById('following-count');
    const appNav = document.getElementById('app-nav');
    const appContainer = document.getElementById('app-container');
    const navAvatar = document.getElementById('nav-avatar');
    const searchInput = document.getElementById('search-input');
    const menuHome = document.getElementById('menu-home');
    const menuTrending = document.getElementById('menu-trending');
    const menuExplore = document.getElementById('menu-explore');
    const menuSaved = document.getElementById('menu-saved');

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const icon = themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
        localStorage.setItem('genzio_theme', theme);
    }

    themeToggle.addEventListener('click', () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme(state.theme);
    });

    applyTheme(state.theme);

    if (navAvatar) {
        navAvatar.src = state.currentUser.avatar;
        navAvatar.alt = state.currentUser.name;
    }

    // No seeding: biarkan kosong jika belum ada data

    function saveArticles() {
        localStorage.setItem('genzio_articles', JSON.stringify(state.articles));
    }

    function saveFollowing() {
        localStorage.setItem('genzio_following', JSON.stringify(state.following));
        updateStats();
    }

    function updateStats() {
        followersCount.textContent = 0;
        followingCount.textContent = state.following.length;
    }

    function getArticlesForView() {
        let list = [...state.articles];
        if (state.view === 'trending') {
            list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
        } else if (state.view === 'saved') {
            list = list.filter(a => state.savedIds.includes(a.id));
        } else if (state.view === 'explore') {
        }
        if (state.searchTerm) {
            const q = state.searchTerm.toLowerCase();
            list = list.filter(a => {
                const inTitle = (a.title || '').toLowerCase().includes(q);
                const inContent = (a.content || '').toLowerCase().includes(q);
                const inTags = (a.tags || []).some(t => t.toLowerCase().includes(q));
                const inAuthor = (a.author?.name || '').toLowerCase().includes(q);
                return inTitle || inContent || inTags || inAuthor;
            });
        }
        return list;
    }

    function renderArticles() {
        articlesContainer.innerHTML = '';
        const list = getArticlesForView();
        if (list.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'article-card';
            empty.innerHTML = `<div class="article-content"><p>Belum ada artikel untuk tampilan ini. Buat artikel pertama kamu!</p></div>`;
            articlesContainer.appendChild(empty);
            return;
        }
        list.forEach(article => {
            const articleEl = document.createElement('div');
            articleEl.className = 'article-card';
            articleEl.id = `article-${article.id}`;
            
            const deleteBtnHTML = article.isOwner 
                ? `<button class="action-btn delete-btn" onclick="deleteArticle(${article.id})"><i class="fa-solid fa-trash"></i> Hapus</button>` 
                : '';

            const tagsHTML = article.tags.map(tag => `<span class="tag">${tag}</span>`).join('');
            
            const commentsHTML = article.comments.map(c => `
                <div class="comment-item">
                    <div class="comment-author">${c.author}</div>
                    <div>${c.text}</div>
                </div>
            `).join('');

            const isSaved = state.savedIds.includes(article.id);

            articleEl.innerHTML = `
                <div class="article-header">
                    <div class="author-info">
                        <img src="${article.author.avatar}" alt="${article.author.name}">
                        <div class="author-details">
                            <h4>${article.author.name}</h4>
                            <span>${article.date}</span>
                        </div>
                    </div>
                    ${deleteBtnHTML}
                </div>
                <div class="article-content">
                    <h2>${article.title}</h2>
                    ${article.image ? `<img src="${article.image}" class="article-image" alt="Article Image">` : ''}
                    <p>${article.content}</p>
                </div>
                <div class="article-tags">
                    ${tagsHTML}
                </div>
                <div class="article-actions">
                    <button class="action-btn like-btn" onclick="toggleLike(${article.id})">
                        <i class="${article.liked ? 'fa-solid' : 'fa-regular'} fa-heart"></i> ${article.likes}
                    </button>
                    <button class="action-btn comment-btn" onclick="toggleComments(${article.id})">
                        <i class="fa-regular fa-comment"></i> ${article.comments.length}
                    </button>
                    <button class="action-btn save-btn ${isSaved ? 'active' : ''}" onclick="toggleSave(${article.id})">
                        <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> ${isSaved ? 'Disimpan' : 'Simpan'}
                    </button>
                    <button class="action-btn share-btn" onclick="shareArticle(${article.id})">
                        <i class="fa-regular fa-paper-plane"></i> Bagikan
                    </button>
                </div>
                <div class="comments-section" id="comments-${article.id}">
                    <div class="comment-input-area">
                        <input type="text" placeholder="Tulis komentar..." id="input-comment-${article.id}">
                        <button class="btn-sm btn-primary" onclick="addComment(${article.id})">Kirim</button>
                    </div>
                    <div class="comment-list">
                        ${commentsHTML}
                    </div>
                </div>
            `;
            articlesContainer.prepend(articleEl);
        });
    }

    window.deleteArticle = (id) => {
        if (confirm('Yakin mau hapus artikel ini?')) {
            state.articles = state.articles.filter(a => a.id !== id);
            saveArticles();
            renderArticles();
        }
    };

    window.toggleLike = (id) => {
        const article = state.articles.find(a => a.id === id);
        if (article) {
            if (article.liked) {
                article.likes--;
                article.liked = false;
            } else {
                article.likes++;
                article.liked = true;
            }
            saveArticles();
            renderArticles();
        }
    };

    window.toggleComments = (id) => {
        const section = document.getElementById(`comments-${id}`);
        section.classList.toggle('show');
    };

    function showToast(text) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        toast.textContent = text;
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hidden');
        }, 1600);
    }

    function buildShareLink(id) {
        const url = new URL(window.location.href);
        url.searchParams.set('post', id);
        return url.toString();
    }

    window.shareArticle = async (id) => {
        const link = buildShareLink(id);
        try {
            if (navigator.share) {
                await navigator.share({ title: 'GenZio', text: 'Lihat artikel di GenZio', url: link });
                showToast('Tautan dibagikan');
                return;
            }
        } catch {}
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(link);
                showToast('Tautan disalin');
            } else {
                const tmp = document.createElement('textarea');
                tmp.value = link;
                document.body.appendChild(tmp);
                tmp.select();
                document.execCommand('copy');
                document.body.removeChild(tmp);
                showToast('Tautan disalin');
            }
        } catch {
            alert(link);
        }
    };

    window.toggleSave = (id) => {
        if (state.savedIds.includes(id)) {
            state.savedIds = state.savedIds.filter(x => x !== id);
        } else {
            state.savedIds.push(id);
        }
        localStorage.setItem('genzio_saved', JSON.stringify(state.savedIds));
        renderArticles();
    };

    window.addComment = (id) => {
        const input = document.getElementById(`input-comment-${id}`);
        const text = input.value.trim();
        if (text) {
            const article = state.articles.find(a => a.id === id);
            if (article) {
                article.comments.push({
                    author: state.currentUser.name,
                    text: text,
                    date: new Date()
                });
                saveArticles();
                renderArticles();
            }
        }
    };

    window.toggleFollow = (btn) => {
        btn.classList.toggle('following');
        if (btn.classList.contains('following')) {
            btn.textContent = 'Mengikuti';
            btn.style.backgroundColor = 'var(--primary-color)';
            btn.style.color = 'white';
            state.following.push('user'); // Simple mock
        } else {
            btn.textContent = 'Ikuti';
            btn.style.backgroundColor = 'var(--bg-color)';
            btn.style.color = 'var(--text-primary)';
            state.following.pop();
        }
        saveFollowing();
    };

    createBtn.addEventListener('click', () => {
        createModal.style.display = 'flex';
    });

    closeModal.addEventListener('click', () => {
        createModal.style.display = 'none';
    });

    window.onclick = (event) => {
        if (event.target == createModal) {
            createModal.style.display = 'none';
        }
    };

    let currentImage = null;
    postImageInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                currentImage = e.target.result;
                imagePreview.style.backgroundImage = `url(${currentImage})`;
                imagePreview.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    submitPostBtn.addEventListener('click', () => {
        const title = document.getElementById('post-title').value;
        const content = document.getElementById('post-content').value;
        const tagsInput = document.getElementById('post-tags').value;
        
        if (!title || !content) {
            alert('Judul dan konten wajib diisi ya!');
            return;
        }

        const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t).map(t => t.startsWith('#') ? t : '#' + t);

        const newArticle = {
            id: Date.now(),
            title,
            content,
            image: currentImage,
            tags,
            author: state.currentUser,
            date: new Date().toLocaleDateString(),
            likes: 0,
            comments: [],
            isOwner: true
        };

        state.articles.push(newArticle);
        saveArticles();
        renderArticles();
        
        document.getElementById('post-title').value = '';
        document.getElementById('post-content').value = '';
        document.getElementById('post-tags').value = '';
        postImageInput.value = '';
        currentImage = null;
        imagePreview.classList.add('hidden');
        createModal.style.display = 'none';
    });

    function setView(view) {
        state.view = view;
        const items = [menuHome, menuTrending, menuExplore, menuSaved];
        items.forEach(el => el && el.classList.remove('active'));
        if (view === 'home' && menuHome) menuHome.classList.add('active');
        if (view === 'trending' && menuTrending) menuTrending.classList.add('active');
        if (view === 'explore' && menuExplore) menuExplore.classList.add('active');
        if (view === 'saved' && menuSaved) menuSaved.classList.add('active');
        renderArticles();
    }

    if (menuHome) menuHome.addEventListener('click', () => setView('home'));
    if (menuTrending) menuTrending.addEventListener('click', () => setView('trending'));
    if (menuExplore) menuExplore.addEventListener('click', () => setView('explore'));
    if (menuSaved) menuSaved.addEventListener('click', () => setView('saved'));

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.searchTerm = e.target.value;
            if (state.view !== 'explore') setView('explore');
            else renderArticles();
        });
    }

    const params = new URLSearchParams(window.location.search);
    const targetPost = params.get('post');
    if (targetPost) {
        setView('explore');
        setTimeout(() => {
            const el = document.getElementById(`article-${targetPost}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                const c = document.getElementById(`comments-${targetPost}`);
                if (c) c.classList.add('show');
                showToast('Tautan artikel dibuka');
            }
        }, 100);
    }
    renderArticles();
    updateStats();
});
