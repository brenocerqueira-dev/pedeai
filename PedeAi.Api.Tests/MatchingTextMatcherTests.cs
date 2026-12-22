using PedeAi.Api.Services;

namespace PedeAi.Api.Tests;

public class MatchingTextMatcherTests
{
    [Fact]
    public void MatchesSameCarModelWhenLongerTitleAddsGenericAdjective()
    {
        Assert.True(MatchingTextMatcher.Matches(
            "Fox 2009 Completo", null,
            "Fox 2009", null));
    }

    [Fact]
    public void RejectsDifferentYearsEvenWhenProductNameMatches()
    {
        Assert.False(MatchingTextMatcher.Matches(
            "Fox 2009", null,
            "Fox 2015", null));
    }

    [Fact]
    public void MatchesOneCharacterTypingMistakeInLongProductTerms()
    {
        Assert.True(MatchingTextMatcher.Matches(
            "Notbook Dell", null,
            "Notebook Dell", null));
    }

    [Fact]
    public void SupportsSynonymsAndAccentInsensitiveText()
    {
        Assert.True(MatchingTextMatcher.Matches(
            "Celular ótimo", "128gb",
            "Smartphone", "128 GB"));
        Assert.True(MatchingTextMatcher.Matches(
            "Televisão Samsung", null,
            "Televisao Samsung", null));
    }

    [Fact]
    public void UsesDescriptionsOnlyAsSecondaryEvidence()
    {
        Assert.True(MatchingTextMatcher.Matches(
            "Notebook Dell", null,
            "Notebook portátil", "Dell"));
        Assert.False(MatchingTextMatcher.Matches(
            "Bicicleta urbana", null,
            "Geladeira duplex", "Sem relação entre os produtos"));
    }
}
