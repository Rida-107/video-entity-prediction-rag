// detection.js - Real-time person detection using MediaPipe
class PersonDetector {
    constructor(videoElement, options = {}) {
        this.video = videoElement;
        this.options = {
            confidenceThreshold: 0.5,
            detectionInterval: 100, // ms between detections
            absenceDelay: 3000, // seconds before confirming person left
            presenceDelay: 1000, // seconds before confirming person present
            ...options
        };

        this.isPersonPresent = false;
        this.confirmationTimer = null;
        this.absenceTimer = null;
        this.detectionRunning = false;
        this.onPersonDetected = null;
        this.onPersonLeft = null;
        this.onDetectionUpdate = null;

        this.initializeDetector();
    }

    async initializeDetector() {
        try {
            // Load MediaPipe pose detection model
            const detectorConfig = {
                modelType: 'lite', // lite, full, heavy
                runtime: 'tfjs', // or 'mediapipe'
                solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/pose'
            };

            this.detector = await window.poseDetection.createDetector(
                window.poseDetection.SupportedModels.PoseLandmarker,
                detectorConfig
            );

            console.log('Person detector initialized');
            this.startDetection();
        } catch (error) {
            console.error('Failed to initialize detector:', error);
            // Fallback to simpler detection method
            this.useFallbackDetection();
        }
    }

    useFallbackDetection() {
        // Simple motion-based detection as fallback
        this.detectMotion = true;
        this.previousFrame = null;
        console.log('Using fallback motion detection');
    }

    startDetection() {
        this.detectionRunning = true;
        this.detectLoop();
    }

    stopDetection() {
        this.detectionRunning = false;
        if (this.detectionInterval) {
            clearTimeout(this.detectionInterval);
        }
    }

    async detectLoop() {
        if (!this.detectionRunning) return;

        try {
            const personDetected = await this.detectPerson();
            this.handleDetectionResult(personDetected);
        } catch (error) {
            console.error('Detection error:', error);
        }

        // Schedule next detection
        setTimeout(() => this.detectLoop(), this.options.detectionInterval);
    }

    async detectPerson() {
        if (this.detector) {
            // Primary: MediaPipe pose detection
            const poses = await this.detector.estimatePoses(this.video);
            const hasValidPose = poses && poses.length > 0 &&
                                poses[0].confidence > this.options.confidenceThreshold;

            if (hasValidPose) {
                const landmarks = poses[0].keypoints;
                const confidence = this.calculatePoseConfidence(landmarks);
                return confidence > this.options.confidenceThreshold;
            }
            return false;
        } else if (this.detectMotion) {
            // Fallback: motion detection
            return this.detectMotionInFrame();
        }

        return false;
    }

    calculatePoseConfidence(landmarks) {
        if (!landmarks || landmarks.length === 0) return 0;

        // Calculate average confidence of key body parts
        let totalConfidence = 0;
        let count = 0;

        // Key body parts for person detection
        const keyPoints = ['nose', 'left_shoulder', 'right_shoulder',
                          'left_hip', 'right_hip'];

        landmarks.forEach(landmark => {
            if (keyPoints.includes(landmark.name) && landmark.visibility) {
                totalConfidence += landmark.visibility;
                count++;
            }
        });

        return count > 0 ? totalConfidence / count : 0;
    }

    detectMotionInFrame() {
        // Simple motion detection for fallback
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = this.video.videoWidth;
        canvas.height = this.video.videoHeight;

        ctx.drawImage(this.video, 0, 0, canvas.width, canvas.height);
        const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height);

        if (!this.previousFrame) {
            this.previousFrame = currentFrame;
            return false;
        }

        // Calculate difference between frames
        let diff = 0;
        const data1 = currentFrame.data;
        const data2 = this.previousFrame.data;

        for (let i = 0; i < data1.length; i += 100) { // Sample pixels for performance
            if (Math.abs(data1[i] - data2[i]) > 30) {
                diff++;
            }
        }

        this.previousFrame = currentFrame;

        // If significant motion detected, assume person is present
        return diff > (currentFrame.width * currentFrame.height / 5000);
    }

    handleDetectionResult(detected) {
        if (detected && !this.isPersonPresent) {
            // Person just appeared - use debounce to avoid false positives
            if (this.absenceTimer) {
                clearTimeout(this.absenceTimer);
                this.absenceTimer = null;
            }

            if (!this.confirmationTimer) {
                this.confirmationTimer = setTimeout(() => {
                    this.isPersonPresent = true;
                    if (this.onPersonDetected) {
                        this.onPersonDetected();
                    }
                    this.confirmationTimer = null;
                }, this.options.presenceDelay);
            }
        } else if (!detected && this.isPersonPresent) {
            // Person potentially left - wait for confirmation
            if (this.confirmationTimer) {
                clearTimeout(this.confirmationTimer);
                this.confirmationTimer = null;
            }

            if (!this.absenceTimer) {
                this.absenceTimer = setTimeout(() => {
                    this.isPersonPresent = false;
                    if (this.onPersonLeft) {
                        this.onPersonLeft();
                    }
                    this.absenceTimer = null;
                }, this.options.absenceDelay);
            }
        } else if (detected && this.isPersonPresent) {
            // Reset absence timer when person is detected
            if (this.absenceTimer) {
                clearTimeout(this.absenceTimer);
                this.absenceTimer = null;
            }
        }

        // Optional: Provide real-time detection updates
        if (this.onDetectionUpdate) {
            this.onDetectionUpdate({
                personDetected: detected,
                personPresent: this.isPersonPresent,
                timestamp: Date.now()
            });
        }
    }

    // Visual feedback for debugging
    drawDetectionOverlay(canvas) {
        if (!this.isPersonPresent) return;

        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, canvas.width, canvas.height);

        // Draw status text
        ctx.fillStyle = '#00ff00';
        ctx.font = '16px Arial';
        ctx.fillText('Person Detected', 10, 30);
    }
}