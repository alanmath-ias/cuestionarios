import React from 'react';
import { parseYoutubeUrl } from '@/lib/youtube';

type VideoEmbedProps = {
  youtubeLink: string;
};

const VideoEmbed: React.FC<VideoEmbedProps> = ({ youtubeLink }) => {
  const parsed = parseYoutubeUrl(youtubeLink, false);
  if (!parsed) return null;

  if (!parsed.embedUrl) {
    return (
      <div className="text-center text-red-400 p-4 text-sm">
        URL de video inválida o no soportada: <br /> {youtubeLink}
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <div className="relative pb-[56.25%] h-0">
        <iframe
          src={parsed.embedUrl}
          title="YouTube video player"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute top-0 left-0 w-full h-full rounded-lg"
        ></iframe>
      </div>
    </div>
  );
};

export default VideoEmbed;
