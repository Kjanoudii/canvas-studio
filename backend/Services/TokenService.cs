using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CanvasStudio.Models;
using Microsoft.IdentityModel.Tokens;

namespace CanvasStudio.Services;

public class TokenService
{
    private readonly string _secret;
    private readonly string _issuer;
    private readonly string _audience;

    public TokenService(IConfiguration config)
    {
        _secret = Environment.GetEnvironmentVariable("JWT_SECRET")
            ?? config["Jwt:Secret"]
            ?? throw new InvalidOperationException("JWT_SECRET not configured.");
        _issuer = Environment.GetEnvironmentVariable("JWT_ISSUER")
            ?? config["Jwt:Issuer"]
            ?? "canvas-studio-api";
        _audience = Environment.GetEnvironmentVariable("JWT_AUDIENCE")
            ?? config["Jwt:Audience"]
            ?? "canvas-studio-app";
    }

    public string Generate(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim("firstName", user.FirstName),
            new Claim("lastName", user.LastName),
        };

        var token = new JwtSecurityToken(
            issuer: _issuer,
            audience: _audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
