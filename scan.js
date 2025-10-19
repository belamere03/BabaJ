class ReceiptScanner {
    constructor() {
        // Elements
        this.backBtn = document.getElementById('backBtn');
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.cameraBtn = document.getElementById('cameraBtn');
        this.changeImageBtn = document.getElementById('changeImageBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.retryBtn = document.getElementById('retryBtn');
        
        // Sections
        this.uploadSection = document.getElementById('uploadSection');
        this.previewSection = document.getElementById('previewSection');
        this.processingStatus = document.getElementById('processingStatus');
        this.resultsSection = document.getElementById('resultsSection');
        this.errorSection = document.getElementById('errorSection');
        
        // Preview and results
        this.previewImage = document.getElementById('previewImage');
        this.extractedText = document.getElementById('extractedText');
        this.progressText = document.getElementById('progressText');
        this.errorMessage = document.getElementById('errorMessage');
        
        // State
        this.currentImage = null;
        this.extractedTextContent = '';
        
        this.init();
    }
    
    init() {
        // Back button
        this.backBtn.addEventListener('click', () => {
            window.location.href = 'home.html';
        });
        
        // Upload button
        this.uploadBtn.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        // File input change
        this.fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                this.handleImageUpload(e.target.files[0]);
            }
        });
        
        // Camera button
        this.cameraBtn.addEventListener('click', () => {
            // On mobile, this will open camera
            this.fileInput.setAttribute('capture', 'environment');
            this.fileInput.click();
            // Remove capture attribute after click
            setTimeout(() => {
                this.fileInput.removeAttribute('capture');
            }, 100);
        });
        
        // Drag and drop
        this.uploadArea.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('drag-over');
        });
        
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('drag-over');
        });
        
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('drag-over');
            
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                this.handleImageUpload(e.dataTransfer.files[0]);
            }
        });
        
        // Change image button
        this.changeImageBtn.addEventListener('click', () => {
            this.resetToUpload();
        });
        
        // Copy button
        this.copyBtn.addEventListener('click', () => {
            this.copyToClipboard();
        });
        
        // Download button
        this.downloadBtn.addEventListener('click', () => {
            this.downloadText();
        });
        
        // Retry button
        this.retryBtn.addEventListener('click', () => {
            this.resetToUpload();
        });
    }
    
    handleImageUpload(file) {
        // Validate file type
        if (!file.type.match('image.*')) {
            alert('Please upload an image file');
            return;
        }
        
        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('Image size must be less than 10MB');
            return;
        }
        
        console.log('📁 Image uploaded:', file.name);
        
        // Read the file
        const reader = new FileReader();
        reader.onload = (e) => {
            this.currentImage = e.target.result;
            this.showPreview(this.currentImage);
            this.performOCR(this.currentImage);
        };
        reader.readAsDataURL(file);
    }
    
    showPreview(imageSrc) {
        // Hide upload section, show preview
        this.uploadSection.style.display = 'none';
        this.previewSection.style.display = 'block';
        
        // Set preview image
        this.previewImage.src = imageSrc;
        
        // Hide results and error initially
        this.resultsSection.style.display = 'none';
        this.errorSection.style.display = 'none';
    }
    
    async performOCR(imageSrc) {
        try {
            console.log('🔍 Starting OCR process...');
            
            // Show processing status
            this.processingStatus.style.display = 'block';
            this.resultsSection.style.display = 'none';
            this.errorSection.style.display = 'none';
            
            // Create Tesseract worker
            const worker = await Tesseract.createWorker('eng', 1, {
                logger: (m) => {
                    console.log(m);
                    if (m.status === 'recognizing text') {
                        const progress = Math.round(m.progress * 100);
                        this.progressText.textContent = `Processing: ${progress}%`;
                    } else {
                        this.progressText.textContent = m.status || 'Processing...';
                    }
                }
            });
            
            console.log('✅ OCR worker initialized');
            
            // Recognize text
            const { data: { text, confidence } } = await worker.recognize(imageSrc);
            
            console.log('✅ OCR completed with confidence:', confidence);
            console.log('Extracted text:', text);
            
            // Terminate worker
            await worker.terminate();
            
            // Check if text was extracted
            if (text && text.trim().length > 0) {
                this.extractedTextContent = text.trim();
                this.showResults(this.extractedTextContent);
            } else {
                throw new Error('No text could be extracted from the image');
            }
            
        } catch (error) {
            console.error('❌ OCR error:', error);
            this.showError(error.message || 'Failed to extract text from image');
        }
    }
    
    showResults(text) {
        // Hide processing, show results
        this.processingStatus.style.display = 'none';
        this.resultsSection.style.display = 'block';
        this.errorSection.style.display = 'none';
        
        // Display extracted text
        this.extractedText.textContent = text;
    }
    
    showError(message) {
        // Hide processing, show error
        this.processingStatus.style.display = 'none';
        this.resultsSection.style.display = 'none';
        this.errorSection.style.display = 'block';
        
        // Set error message
        this.errorMessage.textContent = message;
    }
    
    copyToClipboard() {
        if (!this.extractedTextContent) return;
        
        navigator.clipboard.writeText(this.extractedTextContent)
            .then(() => {
                console.log('✅ Text copied to clipboard');
                
                // Visual feedback
                const originalText = this.copyBtn.innerHTML;
                this.copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> Copied!';
                this.copyBtn.style.background = '#10b981';
                this.copyBtn.style.color = 'white';
                this.copyBtn.style.borderColor = '#10b981';
                
                setTimeout(() => {
                    this.copyBtn.innerHTML = originalText;
                    this.copyBtn.style.background = '';
                    this.copyBtn.style.color = '';
                    this.copyBtn.style.borderColor = '';
                }, 2000);
            })
            .catch((err) => {
                console.error('❌ Failed to copy:', err);
                alert('Failed to copy text to clipboard');
            });
    }
    
    downloadText() {
        if (!this.extractedTextContent) return;
        
        // Create blob
        const blob = new Blob([this.extractedTextContent], { type: 'text/plain' });
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipt-${Date.now()}.txt`;
        
        // Trigger download
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        console.log('✅ Text downloaded');
        
        // Visual feedback
        const originalText = this.downloadBtn.innerHTML;
        this.downloadBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> Downloaded!';
        this.downloadBtn.style.background = '#10b981';
        this.downloadBtn.style.color = 'white';
        this.downloadBtn.style.borderColor = '#10b981';
        
        setTimeout(() => {
            this.downloadBtn.innerHTML = originalText;
            this.downloadBtn.style.background = '';
            this.downloadBtn.style.color = '';
            this.downloadBtn.style.borderColor = '';
        }, 2000);
    }
    
    resetToUpload() {
        // Reset state
        this.currentImage = null;
        this.extractedTextContent = '';
        this.fileInput.value = '';
        
        // Show upload section, hide preview
        this.uploadSection.style.display = 'block';
        this.previewSection.style.display = 'none';
        
        console.log('🔄 Reset to upload screen');
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('📱 Scan Receipt page loaded');
    new ReceiptScanner();
});