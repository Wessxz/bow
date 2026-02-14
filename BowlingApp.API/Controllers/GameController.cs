using BowlingApp.API.Data;
using BowlingApp.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BowlingApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class GameController : ControllerBase
    {
        private readonly BowlingContext _context;

        public GameController(BowlingContext context)
        {
            _context = context;
        }

        // ======================================
        // CREATE GAME
        // ======================================
        [HttpPost]
        public async Task<ActionResult<Game>> CreateGame([FromBody] List<string> playerNames)
        {
            if (playerNames == null || !playerNames.Any())
                return BadRequest("At least one player required.");

            var game = new Game
            {
                Players = new List<Player>()
            };

            foreach (var name in playerNames)
            {
                var player = new Player
                {
                    Name = name,
                    Frames = new List<Frame>()
                };

                // Create 10 frames for each player
                for (int i = 1; i <= 10; i++)
                {
                    player.Frames.Add(new Frame
                    {
                        FrameNumber = i
                    });
                }

                game.Players.Add(player);
            }

            _context.Games.Add(game);
            await _context.SaveChangesAsync();

            return Ok(game);
        }

        // ======================================
        // GET GAME
        // ======================================
        [HttpGet("{id}")]
        public async Task<ActionResult<Game>> GetGame(int id)
        {
            var game = await _context.Games
                .Include(g => g.Players)
                    .ThenInclude(p => p.Frames)
                .FirstOrDefaultAsync(g => g.Id == id);

            if (game == null)
                return NotFound();

            return Ok(game);
        }

        // ======================================
        // ROLL BALL
        // ======================================
        [HttpPost("{gameId}/roll")]
        public async Task<IActionResult> Roll(int gameId, [FromBody] RollRequest request)
        {
            var game = await _context.Games
                .Include(g => g.Players)
                    .ThenInclude(p => p.Frames)
                .FirstOrDefaultAsync(g => g.Id == gameId);

            if (game == null)
                return NotFound("Game not found");

            var player = game.Players.FirstOrDefault(p => p.Id == request.PlayerId);
            if (player == null)
                return NotFound("Player not found");

            // Find the current frame for this player
            var frame = player.Frames
                .OrderBy(f => f.FrameNumber)
                .FirstOrDefault(f =>
                    f.Roll1 == null ||
                    (f.FrameNumber < 10 && f.Roll2 == null && f.Roll1 != 10) ||
                    (f.FrameNumber == 10 && f.Roll3 == null));

            if (frame == null)
                return BadRequest("Game already finished");

            // ================= VALIDATION =================
            if (request.Pins < 0 || request.Pins > 10)
                return BadRequest("Pins must be between 0 and 10.");

            // ================= APPLY ROLL =================
            if (frame.Roll1 == null)
            {
                frame.Roll1 = request.Pins;
            }
            else if (frame.Roll2 == null)
            {
                if (frame.FrameNumber < 10 && (frame.Roll1 + request.Pins) > 10)
                    return BadRequest("Total pins in a frame cannot exceed 10.");

                frame.Roll2 = request.Pins;
            }
            else if (frame.FrameNumber == 10 && frame.Roll3 == null)
            {
                frame.Roll3 = request.Pins;
            }

            // ================= RECALCULATE SCORE =================
            CalculateScores(player);

            // Check if game is finished
            game.IsFinished = game.Players.All(p => p.Frames.All(f => f.Roll1 != null && (f.FrameNumber < 10 ? f.Roll2 != null || f.Roll1 == 10 : f.Roll2 != null && f.Roll3 != null || f.Roll1 == 10)));

            await _context.SaveChangesAsync();

            return Ok(game);
        }

        // ======================================
        // SCORE CALCULATION LOGIC
        // ======================================
        private void CalculateScores(Player player)
        {
            int totalScore = 0;
            var frames = player.Frames.OrderBy(f => f.FrameNumber).ToList();

            for (int i = 0; i < frames.Count; i++)
            {
                var frame = frames[i];
                if (frame.Roll1 == null) break;

                // STRIKE (except 10th frame handled separately)
                if (frame.Roll1 == 10 && frame.FrameNumber < 10)
                {
                    totalScore += 10 + GetNextTwoRolls(frames, i);
                }
                // SPARE
                else if (frame.Roll1 != null && frame.Roll2 != null && frame.Roll1 + frame.Roll2 == 10 && frame.FrameNumber < 10)
                {
                    totalScore += 10 + GetNextRoll(frames, i);
                }
                else
                {
                    totalScore += (frame.Roll1 ?? 0) + (frame.Roll2 ?? 0) + (frame.Roll3 ?? 0);
                }

                frame.Score = totalScore;
            }
        }

        private int GetNextRoll(List<Frame> frames, int index)
        {
            if (index + 1 >= frames.Count) return 0;
            return frames[index + 1].Roll1 ?? 0;
        }

        private int GetNextTwoRolls(List<Frame> frames, int index)
        {
            int score = 0;
            if (index + 1 >= frames.Count) return 0;

            var nextFrame = frames[index + 1];
            score += nextFrame.Roll1 ?? 0;

            if (nextFrame.Roll2 != null)
                score += nextFrame.Roll2.Value;
            else if (index + 2 < frames.Count)
                score += frames[index + 2].Roll1 ?? 0;

            return score;
        }
    }

    public class RollRequest
    {
        public int PlayerId { get; set; }
        public int Pins { get; set; }
    }
}
