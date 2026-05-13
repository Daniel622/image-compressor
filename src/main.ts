import './style.css';
import imageCompression from 'browser-image-compression';

const dropZone = document.getElementById('drop-zone') as HTMLDivElement;
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const browseBtn = document.getElementById('browse-btn') as HTMLButtonElement;
const loadingEl = document.getElementById('loading') as HTMLDivElement;
const resultContainer = document.getElementById('result-container') as HTMLDivElement;
const originalPreview = document.getElementById('original-preview') as HTMLDivElement;
const compressedPreview = document.getElementById('compressed-preview') as HTMLDivElement;
const originalSizeEl = document.getElementById('original-size') as HTMLSpanElement;
const compressedSizeEl = document.getElementById('compressed-size') as HTMLSpanElement;
const downloadLink = document.getElementById('download-link') as HTMLAnchorElement;

// Prevent default drag behaviors
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, preventDefaults, false);
  document.body.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e: Event) {
  e.preventDefault();
  e.stopPropagation();
}

// Highlight drop zone when item is dragged over it
['dragenter', 'dragover'].forEach(eventName => {
  dropZone.addEventListener(eventName, highlight, false);
});

['dragleave', 'drop'].forEach(eventName => {
  dropZone.addEventListener(eventName, unhighlight, false);
});

function highlight() {
  dropZone.classList.add('dragover');
}

function unhighlight() {
  dropZone.classList.remove('dragover');
}

// Handle dropped files
dropZone.addEventListener('drop', handleDrop, false);

function handleDrop(e: DragEvent) {
  const dt = e.dataTransfer;
  if (!dt) return;
  const files = dt.files;
  if (files.length > 0) {
    handleFiles(files[0]);
  }
}

// Handle browse button click
browseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  fileInput.click();
});

// Also trigger on dropzone click anywhere
dropZone.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', function() {
  if (this.files && this.files.length > 0) {
    handleFiles(this.files[0]);
  }
});

function formatBytes(bytes: number, decimals = 2) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function displayImage(file: File, container: HTMLElement) {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onloadend = function() {
    const img = document.createElement('img');
    img.src = reader.result as string;
    container.innerHTML = '';
    container.appendChild(img);
  }
}

async function handleFiles(file: File) {
  if (!file.type.match('image.*')) {
    alert('Please select an image file (JPEG, PNG, WebP, etc).');
    return;
  }

  // Hide dropzone, show loading
  dropZone.classList.add('hidden');
  resultContainer.classList.add('hidden');
  loadingEl.classList.remove('hidden');

  try {
    // Show original image
    displayImage(file, originalPreview);
    originalSizeEl.textContent = formatBytes(file.size);

    // Compression options
    // Target file size is 5MB. We'll set max size to 4.9MB to be safe.
    const options = {
      maxSizeMB: 4.9, 
      maxWidthOrHeight: 4096, // Keep reasonably large resolution
      useWebWorker: true,
      initialQuality: 0.8 // Start with 80% quality
    };

    let compressedFile = file;

    // Only compress if original file is larger than 5MB
    if (file.size > 5 * 1024 * 1024) {
      compressedFile = await imageCompression(file, options);
    }

    // Update compressed UI
    displayImage(compressedFile, compressedPreview);
    compressedSizeEl.textContent = formatBytes(compressedFile.size);

    // Setup download link
    const downloadUrl = URL.createObjectURL(compressedFile);
    downloadLink.href = downloadUrl;
    
    // Set appropriate filename
    const originalName = file.name;
    const extensionIndex = originalName.lastIndexOf('.');
    const nameWithoutExt = extensionIndex !== -1 ? originalName.substring(0, extensionIndex) : originalName;
    const extension = extensionIndex !== -1 ? originalName.substring(extensionIndex) : '';
    downloadLink.download = `${nameWithoutExt}_compressed${extension}`;

    // Hide loading, show results
    loadingEl.classList.add('hidden');
    resultContainer.classList.remove('hidden');

    // Make dropzone visible again at the top for another upload
    dropZone.classList.remove('hidden');
    dropZone.style.padding = '20px';
    dropZone.querySelector('.upload-icon')?.classList.add('hidden');
    (dropZone.querySelector('p') as HTMLElement).textContent = 'Upload another image';
    (dropZone.querySelector('span') as HTMLElement).classList.add('hidden');

  } catch (error) {
    console.error('Error during compression:', error);
    alert('An error occurred during image compression.');
    
    // Reset UI
    loadingEl.classList.add('hidden');
    dropZone.classList.remove('hidden');
  }
}
