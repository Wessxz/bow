import { useState } from 'react';
import PlayerSetup from './components/PlayerSetup';
import ScoreBoard from './components/ScoreBoard';
import RollModal from './components/RollModal';
import GameOverModal from './components/GameOverModal';
import { createGame, getGame, rollBall } from './api/gameService';

const isLive = import.meta.env.VITE_APP_MODE === 'LIVE';

function App() {
    const [game, setGame] = useState(null);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
    const [isRollModalOpen, setIsRollModalOpen] = useState(false);
    const [selectedFrame, setSelectedFrame] = useState(null);
    const [isGameOver, setIsGameOver] = useState(false);

    // -----------------------------
    // START NEW GAME
    // -----------------------------
    const handleStartGame = async (players) => {
        setIsGameOver(false);
        setCurrentPlayerIndex(0);

        try {
            if (isLive) {
                const newGame = await createGame(players);
                setGame(newGame);
            } else {
                // MOCK: create 10 frames with 2 rolls each
                const mockGame = {
                    id: 999,
                    players: players.map((p, i) => ({
                        id: i,
                        name: p,
                        frames: Array.from({ length: 10 }, (_, idx) => ({
                            frameNumber: idx + 1,
                            roll1: null,
                            roll2: null,
                            score: 0
                        })),
                    })),
                };
                setGame(mockGame);
            }
        } catch (error) {
            console.error("Failed to start game:", error);
            alert("Error starting game. Check console.");
        }
    };

    // -----------------------------
    // HANDLE ROLL
    // -----------------------------
    const handleRoll = async (pins) => {
        if (!game) return;

        const playerIndex = selectedFrame ? selectedFrame.playerIndex : currentPlayerIndex;
        const player = game.players[playerIndex];

        // Find current frame (first unfinished frame)
        const frame = player.frames.find(f => f.roll1 === null || (f.roll2 === null && f.roll1 !== 10));
        if (!frame) return;

        // Calculate max pins
        let maxPins = frame.roll1 !== null ? 10 - frame.roll1 : 10;
        if (pins > maxPins) {
            alert(`Invalid roll! Max pins: ${maxPins}`);
            return;
        }

        try {
            if (isLive) {
                await rollBall(game.id, player.id, pins);
                const updatedGame = await getGame(game.id);
                setGame(updatedGame);
            } else {
                // MOCK: update frame without mutating state directly
                const newFrames = player.frames.map(f => {
                    if (f.frameNumber !== frame.frameNumber) return f;
                    const newF = { ...f };
                    if (newF.roll1 === null) newF.roll1 = pins;
                    else if (newF.roll2 === null) newF.roll2 = pins;
                    return newF;
                });

                // Recalculate scores
                const scoredFrames = newFrames.map((f, i) => {
                    const r1 = f.roll1 || 0;
                    const r2 = f.roll2 || 0;
                    return { ...f, score: r1 + r2 + (i > 0 ? newFrames[i - 1].score : 0) };
                });

                const newGame = {
                    ...game,
                    players: game.players.map((p, idx) =>
                        idx === playerIndex ? { ...p, frames: scoredFrames } : p
                    ),
                };
                setGame(newGame);
            }

            // -----------------------------
            // NEXT PLAYER LOGIC
            // -----------------------------
            const allPlayers = game.players;
            let nextPlayerIndex = currentPlayerIndex;
            for (let i = 1; i <= allPlayers.length; i++) {
                const candidateIndex = (currentPlayerIndex + i) % allPlayers.length;
                const candidate = allPlayers[candidateIndex];
                const hasUnfinished = candidate.frames.some(f => f.roll1 === null || (f.roll2 === null && f.roll1 !== 10));
                if (hasUnfinished) {
                    nextPlayerIndex = candidateIndex;
                    break;
                }
            }
            setCurrentPlayerIndex(nextPlayerIndex);

            // -----------------------------
            // CHECK IF GAME IS OVER
            // -----------------------------
            const gameFinished = allPlayers.every(p =>
                p.frames.every(f => f.roll1 !== null && (f.roll2 !== null || f.roll1 === 10))
            );
            setIsGameOver(gameFinished);

            setIsRollModalOpen(false);
            setSelectedFrame(null);
        } catch (error) {
            console.error("Error rolling ball:", error);
            alert("Error rolling. Check console.");
        }
    };

    const activePlayer = game?.players[currentPlayerIndex];

    const onFrameClick = (playerIndex, frameNumber) => {
        setSelectedFrame({ playerIndex, frameNumber });
        setIsRollModalOpen(true);
    };

    const getMaxPinsForModal = () => {
        if (!selectedFrame || !game) return 10;
        const player = game.players[selectedFrame.playerIndex];
        const frame = player.frames[selectedFrame.frameNumber - 1];
        if (frame.roll1 === null) return 10;
        if (frame.roll2 === null) return 10 - frame.roll1;
        return 10;
    };

    const getRollNumberForModal = () => {
        if (!selectedFrame || !game) return 1;
        const player = game.players[selectedFrame.playerIndex];
        const frame = player.frames[selectedFrame.frameNumber - 1];
        if (!frame.roll1) return 1;
        if (frame.roll2 === null) return 2;
        return 1;
    };

    return (
        <div className="min-h-screen bg-gray-100 pb-10">
            {!isLive ? (
                <div className="bg-red-600 text-white text-center py-2 font-bold shadow-md">
                    ⚠️ MOCK MODE: Not Connected to API (Check .env.local)
                </div>
            ) : (
                <div className="bg-green-600 text-white text-center py-2 font-bold shadow-md">
                    ✅ LIVE MODE: Connected to API
                </div>
            )}

            <div className="px-4 py-10">
                <header className="text-center mb-10">
                    <h1 className="text-4xl font-extrabold text-blue-900 tracking-tight">Bowling Score Keeper 🎳</h1>
                    <p className="text-gray-600 mt-2">Midterm Exam Application</p>
                </header>

                <main className="max-w-6xl mx-auto">
                    {!game ? (
                        <PlayerSetup onStartGame={handleStartGame} />
                    ) : (
                        <div className="space-y-8">
                            <div className="bg-white p-6 rounded-xl shadow-lg relative">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-2xl font-bold text-gray-800">Game #{game.id}</h2>
                                    <div className="flex gap-3">
                                        <span className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-bold flex items-center">
                                            Current Turn: {activePlayer?.name}
                                        </span>
                                    </div>
                                </div>

                                <ScoreBoard
                                    gameData={game}
                                    activePlayerIndex={currentPlayerIndex}
                                    onFrameClick={onFrameClick}
                                />
                            </div>
                        </div>
                    )}
                </main>

                {game && (
                    <RollModal
                        isOpen={isRollModalOpen}
                        onClose={() => setIsRollModalOpen(false)}
                        onRoll={handleRoll}
                        playerName={selectedFrame ? game.players[selectedFrame.playerIndex].name : activePlayer?.name}
                        frameNumber={selectedFrame?.frameNumber}
                        rollNumber={getRollNumberForModal()}
                        maxPins={getMaxPinsForModal()}
                    />
                )}

                <GameOverModal
                    isOpen={isGameOver}
                    players={game?.players || []}
                    onRestart={() => {
                        setGame(null);
                        setIsGameOver(false);
                        setCurrentPlayerIndex(0);
                    }}
                />
            </div>
        </div>
    );
}

export default App;
