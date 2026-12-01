using System.Security.Claims;
using Barakat.Api.Data;
using Barakat.Api.DTOs;
using Barakat.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Barakat.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly AuthService _auth;

    public AuthController(AppDbContext db, AuthService auth)
    {
        _db = db;
        _auth = auth;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var user = await _db.AdminUsers.FirstOrDefaultAsync(u => u.Username == req.Username.Trim());
        if (user == null || !_auth.VerifyPassword(user, req.Password))
        {
            return Unauthorized(new { message = "اسم المستخدم أو كلمة المرور غير صحيحة / Invalid username or password" });
        }

        var token = _auth.GenerateJwtToken(user);
        return Ok(new
        {
            token,
            user = new { user.Id, user.Username, user.FullName, user.Role }
        });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(idClaim, out var userId)) return Unauthorized();

        var user = await _db.AdminUsers.FindAsync(userId);
        if (user == null) return Unauthorized();

        return Ok(new { user.Id, user.Username, user.FullName, user.Role });
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req)
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(idClaim, out var userId)) return Unauthorized();

        var user = await _db.AdminUsers.FindAsync(userId);
        if (user == null) return Unauthorized();

        if (!_auth.VerifyPassword(user, req.CurrentPassword))
        {
            return BadRequest(new { message = "كلمة المرور الحالية غير صحيحة / Current password is incorrect" });
        }

        user.PasswordHash = _auth.HashPassword(user, req.NewPassword);
        await _db.SaveChangesAsync();

        return Ok(new { message = "تم تغيير كلمة المرور بنجاح / Password updated successfully" });
    }
}
