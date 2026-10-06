/* eslint-disable @typescript-eslint/no-require-imports */
import piexif from 'piexifjs';
import { Jimp } from 'jimp';

let cvInstance: any = null;

async function getCV() {
    if (cvInstance) return cvInstance;

    const opencv = require('@techstark/opencv-js');

    if (typeof opencv.then === 'function') {
        cvInstance = await opencv;
    } else if (opencv.Mat) {
        cvInstance = opencv;
    } else {
        cvInstance = await new Promise((resolve) => {
            opencv.onRuntimeInitialized = () => resolve(opencv);
        })
    }

    return cvInstance;
}

interface ODMEdits {
  clahe: boolean;
  normalize: boolean;
  saturation: number;
  exposure: number;
  contrast: number;
  sharpenAmount: number;
}

export async function processImage (buffer: Buffer, filename: string, edits: ODMEdits | null): Promise<Buffer> {
    if (!edits || (!edits.clahe && !edits.exposure && !edits.contrast)) {
        return buffer;
    }

    const binaryString = buffer.toString('binary');
    let exifData: any = null;

    // Extracting EXIF
    try {
        exifData = piexif.load(binaryString);
    } catch (e) {
        console.warn(`No EXIF found for ${filename}`);
    }

    // Decoding Image
    const jimpImage = await Jimp.read(buffer);

    const ORIENTATION_TAG = 274;
    if (exifData && exifData["0th"] && exifData["0th"][ORIENTATION_TAG]) {
        const orientation = exifData["0th"][ORIENTATION_TAG];
        let needsRotation = false;

        switch (orientation) {
            case 3:
                jimpImage.rotate(180);
                needsRotation = true;
                break;
            case 6:
                jimpImage.rotate(90);
                needsRotation = true;
                break;
            case 8:
                jimpImage.rotate(270);
                needsRotation = true;
                break;
        }

        if (needsRotation) {
            console.log(`Auto-oriented ${filename} from EXIF state ${orientation}`);
            exifData["0th"][ORIENTATION_TAG] = 1;
        }
    }
    
    if (edits.exposure !== 0) {
        if (edits.exposure > 0) jimpImage.brightness((edits.exposure / 100) + 1);
        if (edits.exposure < 0) jimpImage.brightness(edits.exposure / 100);
    }
    if (edits.contrast !== 0) jimpImage.contrast(edits.contrast / 100);
    if (edits.normalize) jimpImage.normalize();
    if (edits.saturation !== 0) jimpImage.color([{apply: 'saturate', params: [edits.saturation]}]);

    // Clahe
    const needsOpenCV = edits.clahe || edits.sharpenAmount > 0;

    if (needsOpenCV) {
        const cv = await getCV();

        const mat = new cv.Mat(
            jimpImage.bitmap.height,
            jimpImage.bitmap.width,
            cv.CV_8UC4,
        )
        mat.data.set(new Uint8Array(jimpImage.bitmap.data));

        if (edits.clahe) {
            const labMat = new cv.Mat();
            cv.cvtColor(mat, labMat, cv.COLOR_RGBA2RGB);
            cv.cvtColor(labMat, labMat, cv.COLOR_RGB2Lab);

            const channels = new cv.MatVector();
            cv.split(labMat, channels);

            const clahe = new cv.CLAHE(2.0, new cv.Size(8,8));
            clahe.apply(channels.get(0), channels.get(0));

            cv.merge(channels, labMat);
            cv.cvtColor(labMat, mat, cv.COLOR_Lab2RGB);
            cv.cvtColor(mat, mat, cv.COLOR_RGB2RGBA);

            labMat.delete();
            channels.delete();
            clahe.delete();
        }

        if (edits.sharpenAmount != 0) {
            const blurred = new cv.Mat();
            cv.GaussianBlur(mat, blurred, new cv.Size(0,0), 3);
            cv.addWeighted(mat, 1.5 + (edits.sharpenAmount / 100), blurred, 0.5, 0, mat);
            blurred.delete();
        }

        jimpImage.bitmap.data = Buffer.from(mat.data);
        mat.delete();
    }

    // Encode and Re-inject EXIF
    // const processedBuffer = await jimpImage.quality(100).getBufferAsync(Jimp.MIME_JPEG);
    const processedBuffer = await jimpImage.getBuffer('image/jpeg', {quality: 100});

    if (exifData) {
        const processedBinary = processedBuffer.toString('binary');
        const exifBytes = piexif.dump(exifData);
        const finalBinary = piexif.insert(exifBytes, processedBinary);
        return Buffer.from(finalBinary, 'binary');
    }

    return processedBuffer;
}