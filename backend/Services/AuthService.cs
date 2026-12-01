using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Barakat.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Barakat.Api.Services;

public class AuthService
{
    private readonly IConfiguration _config;
    private readonly PasswordHasher<AdminUser> _hasher = new();

    public AuthService(IConfiguration config)
    {
        _config = config;
    }

    public string HashPassword(AdminUser user, string plainPassword)
    {
        return _hasher.HashPassword(user, plainPassword);
    }

    public bool VerifyPassword(AdminUser user, string plainPassword)
    {
        var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, plainPassword);
        return result == PasswordVerificationResult.Success ||
               result == PasswordVerificationResult.SuccessRehashNeeded;
    }

    public string GenerateJwtToken(AdminUser user)
    {
        var secret = _config["Jwt:Key"] ?? "BarakatWholesaleSuperSecretJwtKey2026!@#WinterCollection";
        var issuer = _config["Jwt:Issuer"] ?? "Barakat.Api";
        var audience = _config["Jwt:Audience"] ?? "Barakat.Client";

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role),
            new Claim("fullName", user.FullName)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
