import React from 'react';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white p-8 shadow-sm rounded-xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy for AR Eyes</h1>
        <p className="text-sm text-gray-500 mb-8">Effective Date: October 23, 2026</p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Introduction</h2>
          <p className="leading-relaxed">
            Welcome to AR Eyes. This Privacy Policy explains how we collect, use, and protect your information when you authenticate and use our augmented reality and 3D reconstruction platform.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Information We Collect</h2>
          <ul className="list-disc pl-6 space-y-2 leading-relaxed">
            <li>
              <strong>Google OAuth Data:</strong> When you log in, we collect your email address and basic profile information (such as your name) to authenticate your session and manage your account.
            </li>
            <li>
              <strong>Media and Files:</strong> We collect photos and image batches that you upload specifically for processing into 3D models.
            </li>
            <li>
              <strong>Device Data:</strong> When utilizing AR features, the application requests local camera access via WebXR to anchor 3D models in your physical environment. Camera feeds are processed locally on your device and are not recorded or transmitted to our servers.
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">3. How We Use Your Information</h2>
          <p className="leading-relaxed">
            Your information is strictly used to provide the core functionalities of AR Eyes. Uploaded images are utilized solely for the photogrammetry pipeline to generate your 3D assets. We do not sell your personal data to third parties.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Data Storage and Security</h2>
          <p className="leading-relaxed">
            We implement robust security measures in compliance with standard data protection regulations, including the Personal Data Protection Act (PDPA), to protect against unauthorized access. Cloud storage databases are encrypted, and 3D processing pipelines are secured.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Contact Us</h2>
          <p className="leading-relaxed">
            If you have questions or wish to request the deletion of your account and 3D assets, please contact:
            <br />
            <strong>Ivan Lai Yao En</strong>
            <br />
            Email: [Insert Support Email]
          </p>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;