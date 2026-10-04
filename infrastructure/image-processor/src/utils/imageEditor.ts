import piexif from 'piexifjs';
import { Jimp } from 'jimp';
import { 
    Mat, COLOR_RGBA2RGB, COLOR_RGB2Lab, 
    cvtColor, matFromImageData, MatVector, 
    CLAHE, split, Size, merge,
    COLOR_Lab2RGB, COLOR_RGB2RGBA,
    GaussianBlur,
    addWeighted
} from 'opencv-wasm/types/opencv';

interface ODMEdits {
  objectMasking: boolean;
  clahe: boolean;
  normalize: boolean;
  whiteBalance: number;
  temperature: number;
  tint: number;
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  noise: number;
  sharpenAmount: number;
  clarity: number;
  vibrance: number;
  saturation: number;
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
    
    if (edits.exposure !== 0) jimpImage.brightness(edits.exposure / 100);
    if (edits.contrast !== 0) jimpImage.contrast(edits.contrast / 100);
    if (edits.normalize) jimpImage.normalize();
    if (edits.saturation !== 0) jimpImage.color([{apply: 'saturate', params: [edits.saturation]}]);

    // Clahe
    const needsOpenCV = edits.clahe || edits.sharpenAmount > 0;

    if (needsOpenCV) {
        const mat = matFromImageData({
            width: jimpImage.bitmap.width,
            height: jimpImage.bitmap.height,
            data: jimpImage.bitmap.data
        })

        if (edits.clahe) {
            const labMat = new Mat();
            cvtColor(mat, labMat, COLOR_RGBA2RGB);
            cvtColor(labMat, labMat, COLOR_RGB2Lab);

            const channels = new MatVector();
            split(labMat, channels);

            const clahe = new CLAHE(2.0, new Size(8,8));
            clahe.apply(channels.get(0), channels.get(0));

            merge(channels, labMat);
            cvtColor(labMat, mat, COLOR_Lab2RGB);
            cvtColor(mat, mat, COLOR_RGB2RGBA);

            labMat.delete();
            channels.delete();
            clahe.delete();
        }

        if (edits.sharpenAmount != 0) {
            const blurred = new Mat();
            GaussianBlur(mat, blurred, new Size(0,0), 3);
            addWeighted(mat, 1.5 + (edits.sharpenAmount / 100), blurred, 0.5, 0, mat);
            blurred.delete();
        }

        jimpImage.bitmap.data = Buffer.from(mat.data);
        mat.delete();
    }

    // Encode and Re-inject EXIF
    const processedBuffer = await jimpImage.getBuffer('image/jpeg', {quality: 100});

    if (exifData) {
        const processedBinary = processedBuffer.toString('binary');
        const exifBytes = piexif.dump(exifData);
        const finalBinary = piexif.insert(exifBytes, processedBinary);
        return Buffer.from(finalBinary, 'binary');
    }

    return processedBuffer;
}