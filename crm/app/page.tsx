'use client';

import { useState } from 'react';
import { PENDING_PROFILE_ID_KEY } from '@/lib/profile-draft';

export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    contact: '',
    story: '',
  });

  const handleSubmit = async () => {
    if (!formData.contact || !formData.story) {
      alert('Заполни поля');
      return;
    }

    setIsSending(true);

    try {
      const res = await fetch('/api/send-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        const data = await res.json().catch(() => null);
        const profileId = data && typeof data.id === 'string' ? data.id : null;
        if (profileId) {
          localStorage.setItem(PENDING_PROFILE_ID_KEY, profileId);
        }

        setFormData({ contact: '', story: '' });
        setIsOpen(false);

        window.location.href = '/waiting';
      } else {
        alert('Ошибка сервера');
      }
    } catch (e) {
      alert('Ошибка соединения');
    }

    setIsSending(false);
  };

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center">

      <button
        onClick={() => setIsOpen(true)}
        className="px-8 py-4 bg-white text-black font-bold rounded-xl"
      >
        Request Access
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4">

          <div className="bg-[#111] p-6 w-full max-w-xl rounded-xl">

            <button
              onClick={() => setIsOpen(false)}
              className="mb-4"
            >
              ✕
            </button>

            <input
              value={formData.contact}
              onChange={(e) =>
                setFormData({ ...formData, contact: e.target.value })
              }
              placeholder="Contact (TG / Discord)"
              className="w-full p-3 mb-3 text-black"
            />

            <textarea
              value={formData.story}
              onChange={(e) =>
                setFormData({ ...formData, story: e.target.value })
              }
              placeholder="Story"
              className="w-full p-3 mb-3 text-black"
              rows={6}
            />

            <button
              onClick={handleSubmit}
              disabled={isSending}
              className="w-full py-3 bg-white text-black font-bold"
            >
              {isSending ? 'Sending...' : 'Submit'}
            </button>

          </div>

        </div>
      )}

    </main>
  );
}