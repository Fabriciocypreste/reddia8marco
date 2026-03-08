import React, { memo, useRef, useEffect } from 'react';
import LiveTVVideo from '@/components/LiveTVVideo';
import { Channel } from '@/types';

interface LivePlayerAreaProps {
    selectedChannel: Channel | null;
    isMenuOpen: boolean;
    showVinheta?: boolean;
    onVinhetaEnd?: () => void;
}

const LivePlayerArea: React.FC<LivePlayerAreaProps> = ({ selectedChannel, isMenuOpen, onVinhetaEnd }) => {
    const playerRef = useRef<HTMLDivElement>(null);
    // Removido: inert attribute pode estar causando problemas no WebView Android
    // useEffect(() => {
    //     const el = playerRef.current;
    //     if (!el) return;
    //     if (isMenuOpen) el.setAttribute('inert', '');
    //     else el.removeAttribute('inert');
    // }, [isMenuOpen]);

    useEffect(() => {
        if (!selectedChannel?.stream_url) return;
        try {
            const u = new URL(selectedChannel.stream_url);
            const origin = `${u.protocol}//${u.host}`;
            const link = document.createElement('link');
            link.rel = 'preconnect';
            link.href = origin;
            link.crossOrigin = 'anonymous';
            document.head.appendChild(link);
            const timer = setTimeout(() => {
                try { document.head.removeChild(link); } catch { /* no-op */ }
            }, 8000);
            return () => {
                clearTimeout(timer);
                try { document.head.removeChild(link); } catch { /* no-op */ }
            };
        } catch {}
    }, [selectedChannel?.stream_url]);

    const PlayerContent = React.useMemo(() => {
        if (!selectedChannel) {
            return <div className="w-full h-full" style={{ background: 'transparent' }} />;
        }

        const streamUrl = selectedChannel.stream_url ?? '';
        const ytMatch = streamUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);

        if (ytMatch) {
            const videoId = ytMatch[1];
            return (
                <iframe
                    key={streamUrl}
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&rel=0&modestbranding=1&showinfo=0`}
                    className="absolute inset-0 w-full h-full min-w-full min-h-full border-0"
                    style={{ width: '100%', height: '100%' }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    title={selectedChannel.name}
                    tabIndex={-1}
                />
            );
        }

        return (
            <LiveTVVideo
                streamUrl={streamUrl}
                channelName={selectedChannel.name}
                onStreamReady={onVinhetaEnd}
            />
        );
    }, [selectedChannel?.stream_url, selectedChannel?.name, selectedChannel?.logo, onVinhetaEnd]);

    return (
    <div ref={playerRef} className="live-player-area absolute inset-0 w-full h-full">
        {PlayerContent}
    </div>
    );
};

export default memo(LivePlayerArea);
