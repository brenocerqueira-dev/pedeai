using System.Globalization;
using System.Text;

namespace PedeAi.Api.Services;

public static class MatchingTextMatcher
{
    private const double MatchThreshold = 0.55;
    private const double TitleWeight = 0.8;
    private const double DescriptionWeight = 0.2;

    private static readonly HashSet<string> Stopwords = new(StringComparer.Ordinal)
    {
        "de", "da", "do", "dos", "das", "com", "para", "pra", "em", "na", "no",
        "por", "um", "uma", "e", "ou", "o", "a",
        "completo", "completa", "conservado", "conservada", "seminovo", "usado",
        "novo", "urgente", "barato", "original", "otimo", "excelente", "estado",
        "impecavel", "oportunidade"
    };

    private static readonly IReadOnlyDictionary<string, string> Synonyms =
        new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["celular"] = "smartphone",
            ["smartphone"] = "smartphone",
            ["notebook"] = "laptop",
            ["laptop"] = "laptop",
            ["carro"] = "automovel",
            ["veiculo"] = "automovel",
            ["automovel"] = "automovel",
            ["moto"] = "motocicleta",
            ["motocicleta"] = "motocicleta",
            ["videogame"] = "console",
            ["console"] = "console",
            ["geladeira"] = "refrigerador",
            ["refrigerador"] = "refrigerador"
        };

    public static double Score(
        string? titleA,
        string? descriptionA,
        string? titleB,
        string? descriptionB)
    {
        var termsA = Tokenize(titleA);
        var termsB = Tokenize(titleB);

        if (termsA.Count == 0 || termsB.Count == 0 || ConflictingNumbers(termsA, termsB))
            return 0;

        var matchedTitleTerms = CountMatches(termsA, termsB);
        var shortestTitleCoverage =
            (double)matchedTitleTerms / Math.Min(termsA.Count, termsB.Count);
        var titleJaccard =
            (double)matchedTitleTerms / (termsA.Count + termsB.Count - matchedTitleTerms);
        var titleScore = TitleWeight * shortestTitleCoverage
            + (1 - TitleWeight) * titleJaccard;

        var descriptionTermsA = Tokenize(descriptionA);
        var descriptionTermsB = Tokenize(descriptionB);
        var coverageFromA = Coverage(termsA, termsB.Concat(descriptionTermsB).Distinct().ToList());
        var coverageFromB = Coverage(termsB, termsA.Concat(descriptionTermsA).Distinct().ToList());
        var descriptionSupport = Math.Max(coverageFromA, coverageFromB);

        return titleScore * TitleWeight + descriptionSupport * DescriptionWeight;
    }

    public static bool Matches(
        string? titleA,
        string? descriptionA,
        string? titleB,
        string? descriptionB) =>
        Score(titleA, descriptionA, titleB, descriptionB) >= MatchThreshold;

    private static double Coverage(IReadOnlyList<string> terms, IReadOnlyList<string> candidates)
    {
        if (terms.Count == 0 || candidates.Count == 0)
            return 0;

        return (double)CountMatches(terms, candidates) / terms.Count;
    }

    private static int CountMatches(IReadOnlyList<string> left, IReadOnlyList<string> right)
    {
        var matchedLeftByRight = Enumerable.Repeat(-1, right.Count).ToArray();
        var matches = 0;

        for (var leftIndex = 0; leftIndex < left.Count; leftIndex++)
        {
            var visited = new bool[right.Count];
            if (TryMatch(leftIndex, left, right, matchedLeftByRight, visited))
                matches++;
        }

        return matches;
    }

    private static bool TryMatch(
        int leftIndex,
        IReadOnlyList<string> left,
        IReadOnlyList<string> right,
        int[] matchedLeftByRight,
        bool[] visited)
    {
        for (var rightIndex = 0; rightIndex < right.Count; rightIndex++)
        {
            if (visited[rightIndex] || !Equivalent(left[leftIndex], right[rightIndex]))
                continue;

            visited[rightIndex] = true;
            if (matchedLeftByRight[rightIndex] < 0
                || TryMatch(matchedLeftByRight[rightIndex], left, right, matchedLeftByRight, visited))
            {
                matchedLeftByRight[rightIndex] = leftIndex;
                return true;
            }
        }

        return false;
    }

    private static bool Equivalent(string first, string second)
    {
        var canonicalFirst = Canonicalize(first);
        var canonicalSecond = Canonicalize(second);
        if (canonicalFirst == canonicalSecond)
            return true;

        if (ContainsDigit(first) || ContainsDigit(second)
            || first.Length < 4 || second.Length < 4)
            return false;

        return LevenshteinDistance(PrepareTypoComparison(first), PrepareTypoComparison(second)) <= 1;
    }

    private static bool ConflictingNumbers(IReadOnlyList<string> termsA, IReadOnlyList<string> termsB)
    {
        var shorter = termsA.Count <= termsB.Count ? termsA : termsB;
        var longer = termsA.Count <= termsB.Count ? termsB : termsA;

        return shorter
            .Where(ContainsDigit)
            .Any(number => !longer.Any(candidate => candidate == number));
    }

    private static List<string> Tokenize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return [];

        var decomposed = text.Normalize(NormalizationForm.FormD);
        var cleaned = new StringBuilder(decomposed.Length);

        foreach (var character in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark)
                continue;

            cleaned.Append(char.IsLetterOrDigit(character)
                ? char.ToLowerInvariant(character)
                : ' ');
        }

        return cleaned.ToString()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(term => !Stopwords.Contains(term))
            .Distinct(StringComparer.Ordinal)
            .ToList();
    }

    private static string Canonicalize(string term) =>
        Synonyms.TryGetValue(term, out var canonical) ? canonical : term;

    private static string PrepareTypoComparison(string term) =>
        term.Replace("ph", "f", StringComparison.Ordinal);

    private static bool ContainsDigit(string term) => term.Any(char.IsDigit);

    private static int LevenshteinDistance(string first, string second)
    {
        if (Math.Abs(first.Length - second.Length) > 1)
            return 2;

        var previous = Enumerable.Range(0, second.Length + 1).ToArray();
        var current = new int[second.Length + 1];

        for (var row = 1; row <= first.Length; row++)
        {
            current[0] = row;
            var rowMinimum = current[0];

            for (var column = 1; column <= second.Length; column++)
            {
                var substitutionCost = first[row - 1] == second[column - 1] ? 0 : 1;
                current[column] = Math.Min(
                    Math.Min(current[column - 1] + 1, previous[column] + 1),
                    previous[column - 1] + substitutionCost);
                rowMinimum = Math.Min(rowMinimum, current[column]);
            }

            if (rowMinimum > 1)
                return 2;

            (previous, current) = (current, previous);
        }

        return previous[second.Length];
    }
}
