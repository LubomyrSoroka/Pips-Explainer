import { dominoes, updateStructure, validIndices, validCellsToDirections, check, adjustConditions, satisfiesRegionConditions, copyIndicesAndRegions, resetIndicesAndRegions, foundDominoes, finalSolution, getOtherIndex, isOutOfBoundsOrFilled, noRepeatPossibleDominoPlacements } from "./explainer.js"
import { updateDominoesPerCell } from "./findSingleCellDominoes.js"

const reasoningOnlyOneArea =  `Added because this is the only valid position this particular domino can go in.`;
export const rule_canOnlyBePlacedInOneArea = (originalConditionsPointer, originalRegionsPointer, silenced) => {

    const dominoToPlacements = [];
    // const originalConditionsPointer = indicesToRegion;
    // const originalRegionsPointer = regions;

    const foundPlacements = [];
    const foundAreasAndDominoes = [];
    for (const domino of dominoes) {
        if (foundDominoes.some(foundDomino => foundDomino[0] === domino[0] && foundDomino[1] === domino[1]))
            continue;
        for (const flip of [0, 1]) {
            // consider the domino in each orientation in each cell. Many times, one of the ends will be out of bounds (can obviously disqualify that)
            //for (const [[i, j], directions] of Array.from(noRepeatPossibleDominoPlacements.entries()).map(([key, direction]) => [key.split(',').map(Number), direction])) {
            for (const [cellString, directions] of noRepeatPossibleDominoPlacements.entries()) {
                const [i, j] = cellString.split(',').map(Number);
                if (isOutOfBoundsOrFilled(i, j))
                    continue;
                copyIndicesAndRegions(originalConditionsPointer, originalRegionsPointer);
                if (!satisfiesRegionConditions(i, j, flip ? domino[1] : domino[0]))
                    continue;
                adjustConditions([{ cell: [i, j], value: domino[flip ? 1 : 0] }]);

                for (const direction of directions) {
                    const otherIndices = getOtherIndex([i, j], direction)
                    // if(isOutOfBoundsOrFilled(otherIndices[0], otherIndices[1]))
                    //     continue;


                    let result = check(i, j, domino, direction, flip === 1);
                    if (result) {
                        dominoToPlacements[JSON.stringify(domino)] ??= [];
                        dominoToPlacements[JSON.stringify(domino)].push({ region: [i, j], flipped: flip, direction: direction });
                        // regionToPlacements[JSON.stringify([i, j])] ??= [];
                        // regionToPlacements[JSON.stringify([i, j])].push({ domino: domino, flipped: flip });
                    }
                }
            }
        }
    }
    // I'm not sure this is working after I refactored it and put code into that separate function.
    findSinglePlacements(dominoToPlacements);
    //resetIndicesAndRegions(originalConditionsPointer, originalRegionsPointer)
    return { foundPlacements: foundAreasAndDominoes };
}


export const findSinglePlacements = (originalConditionsPointer, originalRegionsPointer, dominoToPlacements, silenced) => {
    const foundAreasAndDominoes = [];
    for (const [domino, placements] of Object.entries(dominoToPlacements)) {
        // if it's 0, then the configuration is invalid... this can be a useful alternative to the current to add to checking invalid configs.

        // for an example of where this rule can be applied, consider Oct. 18, 2026 Easy. [4, 3] must go in the bottom with the 3 in the nine region.
        if (placements.length === 0) {
            return { type: INVALID_ARRANGEMENT, reason: `The domino ${domino} cannot be placed in any region` };

        }
        else if (placements.length === 1) {
            resetIndicesAndRegions(originalConditionsPointer, originalRegionsPointer);
            // place the domino at its only location.
            const dominoEntry = {
                cell: placements[0].region,
                flipped: placements[0].flipped,
                domino: JSON.parse(domino),
                direction: placements[0].direction,
                reason: reasoningOnlyOneArea
            }

            let otherIndices = getOtherIndex(placements[0].region, placements[0].direction);
            let [index1, index2] = placements[0].flipped ? [1, 0] : [0, 1];
            adjustConditions([{ cell: placements[0].region, value: JSON.parse(domino)[index1] }, { cell: otherIndices, value: JSON.parse(domino)[index2] }]);
            // this value is used for checking if something is out of bounds.
            // but it is also used to check if a domino collides with another one.
            validIndices.delete(`${placements[0].region[0]},${placements[0].region[1]}`);
            validIndices.delete(`${otherIndices[0]},${otherIndices[1]}`);

            updateStructure(silenced);
            if (!silenced) {
                const singlePlacementCells = Array.from(validCellsToDirections).filter(([cell, directions]) => directions.length === 1);
                const placement = { dominoEntry, reasoning: reasoningOnlyOneArea, singlePlacementCells }

                finalSolution.push(placement);
                updateDominoesPerCell(JSON.parse(domino), [placements[0].region, otherIndices], originalConditionsPointer, originalRegionsPointer);
            }
            //foundPlacements.push(placement);
            foundAreasAndDominoes.push(dominoEntry);
            foundDominoes.push(JSON.parse(domino));
        }
    }

    resetIndicesAndRegions(originalConditionsPointer, originalRegionsPointer)
    return { foundPlacements: foundAreasAndDominoes }

}