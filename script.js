const audio = document.getElementById("audioPlayer");
const playButton = document.getElementById("playButton");
const stopButton = document.getElementById("stopButton");
const progressBar = document.getElementById("progressBar");

const musicInput = document.getElementById("musicInput");
const songList = document.getElementById("songList");
const libraryList = document.getElementById("libraryList");
const searchInput = document.getElementById("searchInput");

const homeScreen = document.getElementById("homeScreen");
const libraryScreen = document.getElementById("libraryScreen");

const homeButton = document.getElementById("homeButton");
const libraryButton = document.getElementById("libraryButton");
const nowPlaying = document.getElementById("nowPlaying");

let songs = [];
let currentSong = null;
let currentURL = null;

// DATABASE

const databaseRequest = indexedDB.open("VYBE_Music", 1);

databaseRequest.onupgradeneeded = function(event) {
    const database = event.target.result;

    database.createObjectStore("songs", {
        keyPath: "id"
    });
};

databaseRequest.onsuccess = function(event) {
    const database = event.target.result;

    window.vybeDatabase = database;

    loadSongs();
};

databaseRequest.onerror = function() {
    nowPlaying.textContent = "Could not open music library";
};

// LOAD SONGS

function loadSongs() {
    const transaction = window.vybeDatabase.transaction(
        ["songs"],
        "readonly"
    );

    const store = transaction.objectStore("songs");

    const request = store.getAll();

    request.onsuccess = function() {
        songs = request.result;
        displaySongs();
    };
}

// DISPLAY SONGS

function displaySongs() {
    songList.innerHTML = "";
    libraryList.innerHTML = "";

    const search = searchInput.value.toLowerCase();

    const filteredSongs = songs.filter(song =>
        song.name.toLowerCase().includes(search)
    );

    if (filteredSongs.length === 0) {
        songList.textContent = "No songs found.";
        libraryList.textContent = "Your library is empty.";
        return;
    }

    filteredSongs.forEach(song => {
        createSongRow(song, songList);
        createSongRow(song, libraryList);
    });
}

function createSongRow(song, container) {
    const row = document.createElement("div");
    row.className = "song-row";

    const songButton = document.createElement("button");
    songButton.className = "song-button";
    songButton.textContent = "♫  " + song.name;

    songButton.addEventListener("click", function() {
        selectSong(song);
    });

    const renameButton = document.createElement("button");
    renameButton.className = "rename-button";
    renameButton.textContent = "RENAME";

    renameButton.addEventListener("click", function() {
        renameSong(song);
    });

    row.appendChild(songButton);
    row.appendChild(renameButton);

    container.appendChild(row);
}

// ADD MUSIC

musicInput.addEventListener("change", function() {
    const files = Array.from(musicInput.files);

    if (files.length === 0) {
        return;
    }

    const transaction = window.vybeDatabase.transaction(
        ["songs"],
        "readwrite"
    );

    const store = transaction.objectStore("songs");

    files.forEach(file => {
        if (!file.type.startsWith("audio/")) {
            return;
        }

        store.put({
            id: Date.now() + Math.random(),
            name: file.name.replace(/\.[^/.]+$/, ""),
            blob: file
        });
    });

    transaction.oncomplete = function() {
        musicInput.value = "";
        loadSongs();
    };
});

// RENAME SONG

function renameSong(song) {
    const newName = prompt(
        "Enter the new song name:",
        song.name
    );

    if (!newName || !newName.trim()) {
        return;
    }

    song.name = newName.trim();

    const transaction = window.vybeDatabase.transaction(
        ["songs"],
        "readwrite"
    );

    transaction.objectStore("songs").put(song);

    transaction.oncomplete = function() {
        loadSongs();

        if (currentSong && currentSong.id === song.id) {
            nowPlaying.textContent = "♫ Now Playing: " + song.name;
        }
    };
}

// PLAY SONG

function selectSong(song) {
    if (currentURL) {
        URL.revokeObjectURL(currentURL);
    }

    currentURL = URL.createObjectURL(song.blob);

    audio.src = currentURL;

    currentSong = song;

    nowPlaying.textContent = "♫ Now Playing: " + song.name;

    audio.play().then(function() {
        playButton.textContent = "Ⅱ PAUSE";
    }).catch(function() {
        nowPlaying.textContent = "Could not play this song";
    });
}

// PLAY AND PAUSE

playButton.addEventListener("click", function() {
    if (!currentSong) {
        nowPlaying.textContent = "Choose a song first!";
        return;
    }

    if (audio.paused) {
        audio.play();
        playButton.textContent = "Ⅱ PAUSE";
    } else {
        audio.pause();
        playButton.textContent = "▶ PLAY";
    }
});

// STOP

stopButton.addEventListener("click", function() {
    audio.pause();
    audio.currentTime = 0;

    playButton.textContent = "▶ PLAY";
});

// PROGRESS BAR

audio.addEventListener("timeupdate", function() {
    if (audio.duration) {
        progressBar.max = audio.duration;
        progressBar.value = audio.currentTime;
    }
});

progressBar.addEventListener("input", function() {
    if (audio.duration) {
        audio.currentTime = progressBar.value;
    }
});

audio.addEventListener("ended", function() {
    playButton.textContent = "▶ PLAY";
});

// SEARCH

searchInput.addEventListener("input", displaySongs);

// NAVIGATION

homeButton.addEventListener("click", function() {
    homeScreen.hidden = false;
    libraryScreen.hidden = true;
});

libraryButton.addEventListener("click", function() {
    homeScreen.hidden = true;
    libraryScreen.hidden = false;
    displaySongs();
});
