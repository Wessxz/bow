import axios from "axios";

// Use the Vite environment variable
const API_BASE_URL = import.meta.env.VITE_API_URL; // <-- dynamically from .env.local

// ===============================
// CREATE GAME
// ===============================
export const createGame = async (playerNames) => {
    try {
        const response = await axios.post(API_BASE_URL, playerNames, {
            headers: { "Content-Type": "application/json" },
        });
        return response.data;
    } catch (error) {
        console.error("Error in createGame:", error);
        throw error;
    }
};

// ===============================
// GET GAME
// ===============================
export const getGame = async (gameId) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/${gameId}`);
        return response.data;
    } catch (error) {
        console.error("Error in getGame:", error);
        throw error;
    }
};

// ===============================
// ROLL BALL
// ===============================
export const rollBall = async (gameId, playerId, pins) => {
    try {
        const response = await axios.post(
            `${API_BASE_URL}/${gameId}/roll`,
            { PlayerId: playerId, Pins: pins },
            { headers: { "Content-Type": "application/json" } }
        );
        return response.data;
    } catch (error) {
        console.error("Error in rollBall:", error);
        throw error;
    }
};
