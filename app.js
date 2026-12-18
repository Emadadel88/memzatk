(() => {
  const videoGrid = document.querySelector('#videoGrid');
  const countLabel = document.querySelector('#countLabel');
  const searchInput = document.querySelector('#searchInput');
  const modal = document.querySelector('#playerModal');
  const player = document.querySelector('#videoPlayer');
  const qualitySelect = document.querySelector('#qualitySelect');
  const downloadButton = document.querySelector('#downloadButton');
  const qualityBadge = document.querySelector('#qualityBadge');
  const titleNode = document.querySelector('#playerTitle');
  const emptyState = document.querySelector('#emptyState');
  const allowed = /\.(mp4|webm|mov|m4v|ogv)$/i;
  let library = [];

  const cleanName = (name) => decodeURIComponent(name).replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const qualityFor = (name) => {
    const match = name.match(/(?:[-_.\s])(\d{3,4})p(?:[-_.\s]|$)/i);
    return match ? `${match[1]}p` : '';
  };
  const baseFor = (name) => cleanName(name).replace(/\s*[-_.]?\s*\d{3,4}p\s*$/i, '').trim();
  const qualityRank = (q) => Number.parseInt(q, 10) || 0;
  const niceTitle = (name) => baseFor(name) || cleanName(name) || 'فيديو ميمز';

  function discoverRepository() {
    const host = location.hostname.toLowerCase();
    if (!host.endsWith('.github.io')) return null;
    const owner = host.slice(0, -'.github.io'.length);
    const repo = location.pathname.split('/').filter(Boolean)[0] || `${owner}.github.io`;
    return owner && repo ? { owner, repo } : null;
  }

  async function getFiles() {
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      const response = await fetch('/api/videos');
      if (!response.ok) throw new Error('تعذر تحميل الفيديوهات.');
      return response.json();
    }
    const repo = discoverRepository();
    if (!repo) return [];
    const url = `https://api.github.com/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repo)}/contents/videos?ref=main&v=${Date.now()}`;
    let response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (response.status === 404) {
      response = await fetch(url.replace('ref=main', 'ref=master'), { headers: { Accept: 'application/vnd.github+json' } });
    }
    if (!response.ok) throw new Error('تعذر تحميل الفيديوهات.');
    const files = await response.json();
    if (!Array.isArray(files)) return [];
    const videosPath = `${location.pathname.replace(/\/?$/, '/') }videos/`;
    return files.filter((file) => file.type === 'file' && allowed.test(file.name))
      .map((file) => ({ name: file.name, url: `${videosPath}${encodeURIComponent(file.name)}` }));
  }

  function groupVideos(files) {
    const groups = new Map();
    for (const file of files) {
      const title = niceTitle(file.name);
      const key = title.toLocaleLowerCase();
      if (!groups.has(key)) groups.set(key, { title, variants: [] });
      groups.get(key).variants.push({ ...file, quality: qualityFor(file.name) || '' });
    }
    return [...groups.values()].map((group) => {
      group.variants.sort((a, b) => qualityRank(b.quality) - qualityRank(a.quality));
      return group;
    }).sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  }

  function addThumbnail(thumb, videoUrl, fallback) {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';
    video.src = videoUrl;
    video.addEventListener('loadedmetadata', () => {
      const seekTo = Math.min(0.5, Math.max(0, video.duration / 3));
      if (seekTo) video.currentTime = seekTo;
    }, { once: true });
    video.addEventListener('seeked', () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = document.createElement('img');
        image.alt = '';
        image.src = canvas.toDataURL('image/jpeg', 0.78);
        thumb.replaceChildren(image);
      } catch { /* keep the emoji if the video host blocks thumbnail capture */ }
    }, { once: true });
    video.addEventListener('error', () => { video.removeAttribute('src'); }, { once: true });
    const icon = document.createElement('span');
    icon.className = 'thumb-placeholder';
    icon.textContent = fallback;
    thumb.append(icon);
  }

  function render() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const filtered = library.filter((item) => item.title.toLocaleLowerCase().includes(query));
    videoGrid.replaceChildren();
    countLabel.textContent = `${library.length} ${library.length === 1 ? 'فيديو' : 'فيديوهات'}`;
    emptyState.hidden = library.length !== 0;
    if (!filtered.length && library.length) {
      const noResults = document.createElement('div');
      noResults.className = 'no-results';
      noResults.textContent = 'مش لاقيين ميم بالاسم ده 😶';
      videoGrid.append(noResults);
      return;
    }
    filtered.forEach((item, index) => {
      const best = item.variants[0];
      const card = document.createElement('article');
      card.className = 'video-card';
      card.style.animationDelay = `${Math.min(index * 45, 350)}ms`;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `شاهد ${item.title}`);
      const thumb = document.createElement('div');
      thumb.className = 'thumb';
      addThumbnail(thumb, best.url, ['😂', '💀', '🤡', '😭', '🗿'][index % 5]);
      const play = document.createElement('span');
      play.className = 'thumb-play';
      play.textContent = '▶';
      thumb.append(play);
      const info = document.createElement('div');
      info.className = 'card-info';
      const title = document.createElement('h3');
      title.className = 'video-title';
      title.textContent = item.title;
      const bottom = document.createElement('div');
      bottom.className = 'card-bottom';
      const quality = document.createElement('span');
      quality.className = 'quality-tag';
      quality.textContent = best.quality || 'ORIGINAL';
      bottom.append(quality);
      info.append(title, bottom);
      card.append(thumb, info);
      card.addEventListener('click', () => openPlayer(item));
      card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPlayer(item); } });
      videoGrid.append(card);
    });
  }

  function openPlayer(item) {
    titleNode.textContent = item.title;
    qualitySelect.replaceChildren();
    item.variants.forEach((variant, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = variant.quality || 'الأصلية';
      qualitySelect.append(option);
    });
    const choose = () => {
      const variant = item.variants[Number(qualitySelect.value)] || item.variants[0];
      player.pause();
      player.src = variant.url;
      player.load();
      downloadButton.href = variant.url;
      downloadButton.download = variant.name;
      qualityBadge.textContent = variant.quality ? `جودة ${variant.quality}` : 'النسخة الأصلية';
    };
    qualitySelect.onchange = choose;
    choose();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closePlayer() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    player.pause();
    document.body.style.overflow = '';
  }

  document.querySelector('#goLibrary').addEventListener('click', () => document.querySelector('#library').scrollIntoView({ behavior: 'smooth' }));
  document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', closePlayer));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closePlayer(); });
  searchInput.addEventListener('input', render);

  getFiles().then((files) => { library = groupVideos(files); render(); }).catch(() => {
    countLabel.textContent = 'الفيديوهات مش متاحة دلوقتي';
    emptyState.hidden = false;
  });
})();
