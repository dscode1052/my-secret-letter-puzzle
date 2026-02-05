import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { compressImage, encodeGameData } from '../utils/puzzleUtils';
import { motion } from 'framer-motion';
import { Upload, Link as LinkIcon, Lock, Image as ImageIcon, Send, Copy } from 'lucide-react';

const CreatePuzzle = () => {
    const [image, setImage] = useState(null);
    const [message, setMessage] = useState('');
    const [gridSize, setGridSize] = useState(3);
    const [generatedLink, setGeneratedLink] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0];
        if (file) {
            setLoading(true);
            try {
                const compressed = await compressImage(file, 400, 0.6);
                setImage(compressed);
                setError('');
            } catch (err) {
                setError('이미지 처리에 실패했습니다. 다시 시도해주세요.');
            } finally {
                setLoading(false);
            }
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        maxFiles: 1
    });

    const handleCreate = () => {
        if (!image || !message) {
            setError('이미지와 메시지를 모두 입력해주세요.');
            return;
        }
        setLoading(true);
        try {
            // Encode
            const encoded = encodeGameData(image, message, gridSize);
            // Create full URL
            const baseUrl = window.location.origin + window.location.pathname;
            // Handle hash router if used, but standard clean URL assumes history api.
            // We will assume standard /play/encoded or query param ?data=encoded
            // Prompt says "URL Parameter". 
            // Base64 can be long. Query param is safer? /play?d=...
            const link = `${window.location.origin}/play?d=${encoded}`;

            // Check length warning?
            if (link.length > 30000) {
                setError('메시지나 이미지가 너무 큽니다. 더 작은 이미지를 사용하거나 메시지를 줄여주세요.');
                setGeneratedLink('');
            } else {
                setGeneratedLink(link);
            }
        } catch (e) {
            setError('링크 생성 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedLink);
        alert('링크가 복사되었습니다! 친구에게 보내보세요 💌');
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md w-full bg-white/10 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10"
            >
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-violet-500">
                        Secret Letter Puzzle
                    </h1>
                    <p className="text-gray-400 mt-2 text-sm">퍼즐 속에 마음을 숨겨 보내세요</p>
                </div>

                {/* Image Upload */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-300 mb-2">1. 이미지 선택</label>
                    <div
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer overflow-hidden relative ${isDragActive ? 'border-pink-500 bg-pink-500/10' : 'border-gray-600 hover:border-gray-400 bg-black/20'
                            }`}
                        style={{ minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <input {...getInputProps()} />
                        {image ? (
                            <img src={image} alt="Preview" className="absolute inset-0 w-full h-full object-cover rounded-xl" />
                        ) : (
                            <div className="space-y-2">
                                <ImageIcon className="w-10 h-10 mx-auto text-gray-400" />
                                <p className="text-xs text-gray-400">이미지를 드래그하거나 클릭하세요</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Message Input */}
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-300 mb-2">2. 비밀 메시지 (200자)</label>
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        maxLength={200}
                        placeholder="여기에 숨길 메시지를 적어주세요..."
                        className="w-full bg-black/20 border border-gray-600 rounded-xl p-4 text-sm text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none resize-none h-24"
                    />
                </div>

                {/* Difficulty */}
                <div className="mb-8">
                    <label className="block text-sm font-medium text-gray-300 mb-2">3. 난이도</label>
                    <div className="flex gap-2 bg-black/20 p-1 rounded-xl">
                        {[3, 4, 5].map((size) => (
                            <button
                                key={size}
                                onClick={() => setGridSize(size)}
                                className={`flex-1 py-2 text-sm rounded-lg transition-all font-medium ${gridSize === size
                                    ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-lg'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                {size}x{size}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Action */}
                <div className="space-y-4">
                    {!generatedLink ? (
                        <button
                            onClick={handleCreate}
                            disabled={loading || !image || !message}
                            className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all ${loading || !image || !message
                                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                : 'bg-white text-black hover:scale-[1.02] shadow-xl shadow-white/10'
                                }`}
                        >
                            {loading ? '생성 중...' : (
                                <>
                                    <Lock className="w-5 h-5" />
                                    퍼즐 생성하기
                                </>
                            )}
                        </button>
                    ) : (
                        <div className="space-y-3">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-green-500/20 border border-green-500/50 p-4 rounded-xl text-center"
                            >
                                <p className="text-green-400 text-sm font-medium mb-2">💌 비밀 편지가 봉인되었습니다!</p>
                                <div className="flex items-center gap-2 bg-black/40 p-2 rounded-lg">
                                    <input
                                        type="text"
                                        readOnly
                                        value={generatedLink}
                                        className="flex-1 bg-transparent text-xs text-gray-300 outline-none"
                                    />
                                    <button onClick={copyToClipboard} className="text-white hover:text-green-400">
                                        <Copy className="w-4 h-4" />
                                    </button>
                                </div>
                            </motion.div>

                            <button
                                onClick={copyToClipboard}
                                className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2"
                            >
                                <LinkIcon className="w-5 h-5" />
                                링크 복사하기
                            </button>

                            <button
                                onClick={() => setGeneratedLink('')}
                                className="w-full py-2 text-gray-400 hover:text-white text-sm"
                            >
                                다시 만들기
                            </button>
                        </div>
                    )}
                    {error && <p className="text-red-400 text-center text-sm">{error}</p>}
                </div>

            </motion.div>
        </div>
    );
};

export default CreatePuzzle;
