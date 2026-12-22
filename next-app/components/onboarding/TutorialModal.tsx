'use client';

import React from 'react';
import { X, PlayCircle, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TutorialModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function TutorialModal({ isOpen, onClose }: TutorialModalProps) {
    const handleClose = () => {
        onClose();
    };



    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                    />

                    {/* Modal Card */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="relative w-full max-w-2xl bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[12px] shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-[var(--color-line)] flex justify-between items-start">
                            <div className="flex gap-4">
                                <div className="w-12 h-12 rounded-full bg-[#E8C15A]/10 flex items-center justify-center flex-shrink-0">
                                    <PlayCircle className="text-[#E8C15A]" size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-medium text-white mb-1">
                                        Welcome to ICPC HUE
                                    </h2>
                                    <p className="text-[var(--color-text-secondary)] text-sm">
                                        Quick guide to accessing your account and training materials.
                                    </p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="px-2 py-0.5 rounded-full bg-white/[0.04] text-[var(--color-text-secondary)] text-xs font-mono border border-[var(--color-line)]">
                                            2 min
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={handleClose}
                                aria-label="Close" className="-m-2 p-3 text-[var(--color-text-secondary)] hover:text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Video Content */}
                        <div className="relative aspect-video bg-black">
                            <iframe
                                width="100%"
                                height="100%"
                                src="https://www.youtube.com/embed/mhcmiVfol90?autoplay=1"
                                title="Login Tutorial"
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="absolute inset-0"
                            ></iframe>
                        </div>

                        {/* Footer */}
                        <div className="p-6 bg-[var(--color-surface)] border-t border-[var(--color-line)] flex justify-end">
                            <button
                                onClick={handleClose}
                                className="px-6 py-3 bg-[var(--color-action)] hover:bg-[var(--color-action-hover)] text-black font-medium rounded-[9px] transition-all flex items-center gap-2"
                            >
                                I understand
                                <CheckCircle size={18} />
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
