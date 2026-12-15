// given a sum region, calculate all the combinations of pip values that can produce that sum.
// e.g. for 8 with 2 cells you have 2+6, 3+5 and 4+4 (assuming that you currently have dominoHalves with these values).

// const sums = {
//     0: [0, 0],
//     1: [0, 1],
//     2: [[0, 2], [1, 1]],
//     3: [[0, 3], [1, 2]],
//     4: [[0, 4], [1, 3], [2, 2]],
//     5: [[0, 5], [1, 4], [2, 3]],
//     6: [[0, 6], [1, 5], [2, 4], [3, 3]],
//     7: [[1, 6], [2, 5], [3, 4]],
//     8: [[2, 6], [3, 5], [4, 4]],
//     9: [[3, 6], [4, 5]],
//     10: [[4, 6], [5, 5]],
//     11: [[5, 6]],
//     12: [[6, 6]]
// }

// const getCombinations = (sum, numberOfCells) => {
//     let numberOfSummands = 2;
//     let combinations = [];

//     for (let i = 0; i <= Math.floor(sum / 2); ++i) {
//         combinations.push([sum - i, i]);
//     }

//     let nextCombinations = [];
//     while (numberOfSummands < numberOfCells) {
//         combinations.forEach((combination) => {
//             if (combination.slice(1).some(value => value > 6))
//                 return;
//             for (let i = 0; i <= Math.floor(combination[0] / 2); ++i) {
//                 nextCombinations.push([combination[0] - i, i, ...combination.slice(1)]);
//             }
//         })
//         combinations = [...nextCombinations];
//         nextCombinations = [];
//         ++numberOfSummands;
//     }

//     combinations = combinations.filter(combination => !combination.some(value => value > 6));
//     return combinations;
// }

//console.log(JSON.stringify(getCombinations(18, 4), null, 2));

import {
    dominoPartCounts, INVALID_ARRANGEMENT, regions, indicesToRegion, resetIndicesAndRegions, resetPartCounts,
    copyPartCounts, copyIndicesAndRegions, hasDouble
} from "./explainer.js";


const SUM = 'sum';
const GREATER = 'greater';
const LESS = 'less';
const EQUALS = 'equals'
const UNEQUAL = 'unequal';

//copied from chatgpt. This is for generating all combination for unequals regions.
function generateCombinations(n, c) {
    const result = [];

    function backtrack(start, current) {
        if (current.length === c) {
            result.push([...current]);
            return;
        }

        for (let i = start; i <= n; i++) {
            current.push(i);
            backtrack(i + 1, current);
            current.pop();
        }
    }
    backtrack(1, []);

    result.map(combination => {
        const object = {0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6:0};
        for(const value of combination){
            object[value] = 1;
        }
        return object;
    })

    return result;
}

export const getCombinations = (target, numberOfCells, type = SUM, requiresDouble) => {
    let minNumberOfPipsUsed = {0: Infinity, 1: Infinity, 2: Infinity, 3: Infinity, 4: Infinity, 5: Infinity, 6: Infinity};
    let unusedPipsValues = new Set([0, 1, 2, 3, 4, 5, 6]);
    let totalCombinations = new Set();

    let targets = [];
    switch (type) {
        case SUM:
            targets = [target];
            break;
        case GREATER:
            for (let i = target + 1; i <= numberOfCells * 6; ++i) {
                targets.push(i);
            }
            break;
        case LESS:
            for (let i = 0; i < target; ++i) {
                targets.push(i);
            }
            break;
        case EQUALS:
            let numberOfPossibleValues = 0;
            let validDominoParts = new Set();
            for (const [dominoPart, count] of Object.entries(dominoPartCounts).map(([key, value]) => [Number(key), value])) {
                if(requiresDouble && !hasDouble[dominoPart])
                    continue;
                if (count >= numberOfCells) {
                    numberOfPossibleValues += 1;
                    validDominoParts.add(dominoPart);
                }
            }
            const minNumberOfPipsUsed = {0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0};
            for(const dominoPart of validDominoParts)
                totalCombinations.add(JSON.stringify({[dominoPart]: numberOfCells}));
            if(validDominoParts.size === 1)
                minNumberOfPipsUsed[validDominoParts.values().next().value] = numberOfCells;
            const unusedPipsValues = (new Set([0,1,2,3,4,5,6])).difference(validDominoParts);
            return {totalCombinations, minNumberOfPipsUsed, unusedPipsValues};
        case UNEQUAL:
            totalCombinations = generateCombinations(6, numberOfCells);
            for (const combination of totalCombinations) {
                for (let i = 0; i <= 6; ++i)
                    minNumberOfPipsUsed[i] = Math.min(minNumberOfPipsUsed[i], combination[i] ?? 0);
                unusedPipsValues = unusedPipsValues.difference(new Set(Object.keys(combination).map(Number)));
            }
            totalCombinations.map(combination => JSON.stringify(combination));
            return {totalCombinations, minNumberOfPipsUsed, unusedPipsValues};
    }
    if(numberOfCells === 1){
        for(const target of targets){
            totalCombinations.add(JSON.stringify({[target]: 1}));
        }
        unusedPipsValues = unusedPipsValues.difference(new Set(targets))
        minNumberOfPipsUsed = {0: 0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0};
        if(totalCombinations.size === 1)
            minNumberOfPipsUsed[targets[0]] = 1;
    }
    else{
        for (const target of targets) {
            let numberOfSummands = 2;
            let combinations = new Set();
            for (let i = 0; i <= Math.floor(target / 2); ++i) {
                if (target - i === i) {
                    combinations.add(JSON.stringify({ [i]: 2 }));
                } else {
                    combinations.add(JSON.stringify({ [target - i]: 1, [i]: 1 }));
                }
            }

            while (numberOfSummands < numberOfCells) {
                Array.from(combinations).forEach((combination) => {
                    combinations.delete(combination);
                    let combinationObjectOriginal = JSON.parse(combination);
                    let maxKey = -1;
                    let numberKeysOverSix = 0;
                    for (const key of Object.keys(combinationObjectOriginal).map(Number)) {
                        if (key > maxKey)
                            maxKey = key;
                        if (key > 6)
                            numberKeysOverSix++;
                        if (numberKeysOverSix > 1)
                            return;
                    }

                    for (let i = 0; i <= Math.floor(maxKey / 2); ++i) {
                        let combinationObject = { ...combinationObjectOriginal }
                        combinationObject[maxKey] -= 1;
                        if (combinationObject[maxKey] === 0)
                            delete combinationObject[maxKey];
                        combinationObject[i] = (combinationObject[i] ?? 0) + 1;
                        combinationObject[maxKey - i] = (combinationObject[maxKey - i] ?? 0) + 1;
                        combinations.add(JSON.stringify(combinationObject))
                    }
                })
                ++numberOfSummands;
            }


            for (const combination of combinations) {
                let combinationObject = JSON.parse(combination);
                // if this is an invalid combination or we don't have enough of a certain value, then disqualify this.

                // is it necessary to check so early that combinationObject[value] has a value greater than dominoPartCounts[value]
                if (Object.keys(combinationObject).some(value => Number(value) > 6 || combinationObject[value] > dominoPartCounts[value])) {
                    //if (Object.keys(combinationObject).some(value => Number(value) > 6)) {
                    combinations.delete(combination);
                    continue;
                }
                for (let i = 0; i <= 6; ++i) {
                    minNumberOfPipsUsed[i] = Math.min(minNumberOfPipsUsed[i], combinationObject[i] ?? 0);
                }
                unusedPipsValues = unusedPipsValues.difference(new Set(Object.keys(combinationObject).map(Number)))
            }

            totalCombinations = new Set([...totalCombinations, ...combinations]);
        }
    }
    return { totalCombinations, minNumberOfPipsUsed, unusedPipsValues };
}


// assumes previous valid combinations and the new pip value that you added.
export const updateCombinations = (previousCombinations, addedValue, oldMinPipCounts = null) => {
    if (!previousCombinations)
        return;
    let newCombinations = new Set();
    let unusedPipsValues = new Set([0, 1, 2, 3, 4, 5, 6]);
    for (const combination of previousCombinations) {
        const combinationObject = JSON.parse(combination);
        if (combinationObject[addedValue] > 0) {
            const newObject = { ...combinationObject, [addedValue]: combinationObject[addedValue] - 1 }
            if (newObject[addedValue] === 0)
                delete newObject[addedValue];
            newCombinations.add(JSON.stringify(newObject))
        }
    }

    // can attempt to modify the dominoPartCounts directly from update.
    // but then this may require reseting dominoPartCounts when this is called in lookahead.

    // const minPipCounts = {}
    // for (let i = 0; i <= 6; ++i)
    //     minPipCounts[i] = Infinity;

    // for (const combination of newCombinations) {
    //     let combinationObject = JSON.parse(combination);
    //     unusedPipsValues = unusedPipsValues.difference(new Set(Object.keys(combinationObject).map(Number)));
    //     for (let i = 0; i <= 6; ++i)
    //         minPipCounts[i] = Math.min(minPipCounts[i], combinationObject[i] ?? 0);
    // }

    // let modifiedDominoPartCounts = false;
    // for (let i = 0; i <= 6; ++i) {
    //     const difference = minPipCounts[i] - oldMinPipCounts[i];
    //     if(difference > 0)
    //         modifiedDominoPartCounts = true; 
    //     dominoPartCounts[i] -= difference;
    // }


    for (const combination of newCombinations) {
        let combinationObject = JSON.parse(combination);
        unusedPipsValues = unusedPipsValues.difference(new Set(Object.keys(combinationObject).map(Number)));
    }

    // return whether you modified the dominoPartCounts.
    // after the calling function receives this, should it call removeCombinations right away, or should it way until
    // you call adjustconditions on the second cell?
    //return { newCombinations, unusedPipsValues, minPipCounts, modifiedDominoPartCounts };
    return { newCombinations, unusedPipsValues };
}

export const updateDominoPartCounts = (combinationRegion) => {

    for (let i = 0; i <= 6; ++i) {
        combinationRegion.minNumberOfPipsUsed[i] = Infinity;
    }
    for (const combination of combinationRegion.combinations) {
        for (let i = 0; i <= 6; ++i)
            combinationRegion.minNumberOfPipsUsed[i] = Math.min(combinationRegion.minNumberOfPipsUsed[i], JSON.parse(combination)[i] ?? 0);
    }

    combinationRegion.unusedPipsValues = new Set([0, 1, 2, 3, 4, 5, 6]);
    for (const combination of combinationRegion.combinations) {
        combinationRegion.unusedPipsValues = combinationRegion.unusedPipsValues.difference(new Set(Object.keys(JSON.parse(combination)).map(Number)));
    }

    // I can't find which puzzle I solved by adding this. I think this is wrong though...

    // now you need to recount the pip counts with the new minNumberOfPipsUsed.
    // if the pip counts change, then you need to check the other regions to see if any of them need to have any of their combinations removed.
    // reset the regions to be all available regions. The end of the loop will remove the current region.
    // let shouldCheckRegionsAgain = false;
    // for (let i = 0; i <= 6; ++i) {
    //     const difference = combinationRegion.minNumberOfPipsUsed[i] - oldMinPipCounts[i];
    //     if (difference > 0)
    //         shouldCheckRegionsAgain = true;
    //     dominoPartCounts[i] -= difference;
    // }
    // return shouldCheckRegionsAgain;

}


export const removeCombinations = () => {
    // if using any of the combinations causes you to go over the count for that pip,
    // then you can remove that combination. You could then attempt to count the minimum pip counts,
    const combinationRegions = regions.filter(region => region.combinations && region.combinations.size > 1);
    let regionsToCheck = combinationRegions;

    while (regionsToCheck.length > 0) {
        const combinationRegion = regionsToCheck.pop();
        //const oldMinPipCounts = structuredClone(combinationRegion.minNumberOfPipsUsed);
        let deleted = false;
        for (const combination of combinationRegion.combinations) {
            const combinationObject = JSON.parse(combination);
            for (const [pipsValue, numberOfPips] of Object.entries(combinationObject)) {
                if (dominoPartCounts[pipsValue] - numberOfPips < 0) {
                    combinationRegion.combinations.delete(combination);
                    deleted = true;
                    break;
                }
            }
        }

        //if (combinationRegion.combinations.size === 1) {
            // checks if the combination is one pip value multiple times. If so, then it adds the 1 cell regions
            //alterOneCombinationRegion(combinationRegion.combinations, combinationRegion.indices);
            //const onlyCombo = JSON.parse(combinationRegion.combinations.values().next().value);
            // for (const region of combinationRegions) {
            //     // should I be comparing the stringifed versions of these?
            //     if (region !== combinationRegion)
            //         regionsToCheck.add(region);
            // }
        //}
        // this should only really happen when test combinations calls this.
        if(combinationRegion.combinations.size === 0){
            return {type: INVALID_ARRANGEMENT}
        }

        if (deleted) {
            // update the unused values and the min pip count values.
            updateDominoPartCounts(combinationRegion);
            //const shouldCheckRegionsAgain = updateDominoPartCounts(combinationRegion);
            if(combinationRegion.combinations.size === 1){
                const combination = combinationRegion.combinations.values().next().value;
                for (const [pipsValue, numberOfPips] of Object.entries(JSON.parse(combination))) {
                    dominoPartCounts[pipsValue] -= numberOfPips;
                }
            }
            // if (shouldCheckRegionsAgain)
                // are you sure !== will work properly here?
            regionsToCheck = combinationRegions.filter(region => region !== combinationRegion && (region?.combinations?.size > 1));
        }
    }

    // const { indicesToRegionCopy, regionsCopy } = structuredClone({ indicesToRegionCopy: indicesToRegion, regionsCopy: regions });

    // regionsCopy.forEach(region => {
    //     if(region?.combinations){
    //         // is there a reason why I made it a set?
    //         region.combinations = new Set(Array.from(region.combinations).map(combination => JSON.parse(combination)))
    //     }
    // })

    // const result = AC3withBackTracking(regionsCopy, indicesToRegionCopy, dominoPartCounts, new Set() );

    // if(result !== false){
    //     resetIndicesAndRegions(result.indicesToRegionCopy, result.regionsCopy) 
    //     resetPartCounts(result.dominoPartCountsCopy);
    //     regions.forEach(region => {
    //         if(region?.combinations){
    //             region.combinations = new Set(Array.from(region.combinations).map(combination => JSON.stringify(combination)))
    //         }
    //     });
    // }
    // else{
    //     resetIndicesAndRegions(indicesToRegion, regions) 
    //     resetPartCounts(dominoPartCounts);
    //     return {type: INVALID_ARRANGEMENT, reason: "AC3 Failed because..."};
    // }

}

export const testCombinations = () => {
    // for every region and every combination in every region, test that combination (remove the domino pip counts) then run removeCombinations
    // if it returns INVALID_CONFIGURATION, then you can remove the original combination you tested from the valid list of combinations.
    let { indicesToRegionCopy, regionsCopy } = structuredClone({ indicesToRegionCopy: indicesToRegion, regionsCopy: regions });
    let dominoPartCountsCopy = structuredClone(dominoPartCounts);
    let i = 0
    while( i < regions.length){
        let shouldCheckRegionsAgain = false;
        if(regions[i]?.combinations && regions[i].combinations.size > 1){
            for(const combination of regions[i].combinations){
                for (const [pipsValue, numberOfPips] of Object.entries(JSON.parse(combination))) {
                    // this could possibly occur after subtracting the part counts after the result is INVALID_ARRANGEMENT
                        dominoPartCounts[pipsValue] -= numberOfPips;

                }
                // if(regions[i].combinations.size === 1){
                //     copyPartCounts(dominoPartCountsCopy);
                //     copyIndicesAndRegions(indicesToRegionCopy, regionsCopy);
                //     updateDominoPartCounts();
                //     const combination = regions[i].combinations.values().next().value;
                //     for (const [pipsValue, numberOfPips] of Object.entries(JSON.parse(combination))) {
                //         dominoPartCounts[pipsValue] -= numberOfPips;
                //     }
                //     shouldCheckRegionsAgain = true;
                //     ({ indicesToRegionCopy, regionsCopy } = structuredClone({ indicesToRegionCopy: indicesToRegion, regionsCopy: regions }));
                //     dominoPartCountsCopy = structuredClone(dominoPartCounts);
                // }
                //const originalRegion = structuredClone(region);
                delete regions[i].combinations;
                const result = removeCombinations();

                copyPartCounts(dominoPartCountsCopy);
                copyIndicesAndRegions(indicesToRegionCopy, regionsCopy);

                if(result?.type === INVALID_ARRANGEMENT){
                    // even though I made regions now point back to the copy without any changes, this region pointer still points to a region from the old regions.
                    //region.combinations.delete(combination);

                    // so instead, find the region with the same index as the current one and edit that.
                    regions[i].combinations.delete(combination);
                    updateDominoPartCounts(regions[i]);
                    if(regions[i].combinations.size === 1){
                        const combination = regions[i].combinations.values().next().value;
                        for (const [pipsValue, numberOfPips] of Object.entries(JSON.parse(combination))) {
                            dominoPartCounts[pipsValue] -= numberOfPips;
                        }
                        // this shouldn't return an invalid configuration I don't think...
                        removeCombinations();
                        shouldCheckRegionsAgain = true;
                    }
                    // now update the domino part counts again
                    ({ indicesToRegionCopy, regionsCopy } = structuredClone({ indicesToRegionCopy: indicesToRegion, regionsCopy: regions }));
                    dominoPartCountsCopy = structuredClone(dominoPartCounts);
                }
            }
            if(regions[i].combinations.size === 0)
                return {type: INVALID_ARRANGEMENT, reason: `No combination of values is valid for region ${regions[i].indices}`}
        }
        if(shouldCheckRegionsAgain)
            i = 0;
        else
            ++i;
    }
}


const isConsistent = (originalCombination, region, regions, dominoPartCounts) => {
    // this should be every region... but I haven't given 1 cell sum regions combinations yet.
    //regionsToCheck = new Set(regions.filter(region => region.combinations));
    let regionsToCheck = regions.filter(region => region?.combinations && region.combinations.size > 1);

    for (const [pipsValue, numberOfPips] of Object.entries(originalCombination)) {
        dominoPartCounts[pipsValue] -= numberOfPips;
    }
    while (regionsToCheck.length > 0) {
        const otherRegion = regionsToCheck.pop();
        if(otherRegion === region)
            continue;
        for (let combination of otherRegion.combinations) {
            let deleted = false;
            for (const [pipsValue, numberOfPips] of Object.entries(combination)) {
                if (dominoPartCounts[pipsValue] - numberOfPips < 0) {
                    deleted = otherRegion.combinations.delete(combination);
                    if(deleted){
                        if(otherRegion.combinations.size === 0)
                            return false;
                        // if you removed something, then you need to make sure to add this region back in to the regionsToCheck (if it isn't there already)
                        // regionsToCheck.add(otherRegion)
                        // or actually do you just need to add everything???
                        // maybe it's just the regions that contain at least one of the values of the rest of otherRegion's combos.
                        regionsToCheck = regions.filter(region => region?.combinations && region.combinations.size > 1);
                    }
                }
            }
        }
    }
    return true;
}

const COMPLETE = 7;

const AC3withBackTracking = (regions, indicesToRegions, dominoPartCounts, selectedRegions) => {

    const { indicesToRegionCopy, regionsCopy } = structuredClone({ indicesToRegionCopy: indicesToRegions, regionsCopy: regions });
    const dominoPartCountsCopy = structuredClone(dominoPartCounts);


    const newSelectedRegions = new Set(selectedRegions);

    // select a region with more than one combination.
    const region = selectRegion(regionsCopy, newSelectedRegions);
    if(region === COMPLETE)
        return {regionsCopy, indicesToRegionCopy, dominoPartCountsCopy} ;
    newSelectedRegions.add(region);
    // no value selecting heuristic was implemented
    for (const combination of region.combinations){
        // should you restore the state of the game if combination is not consistent?
        // (dominoPartCounts and the combinations of the regions)
        if(isConsistent(combination, region, regionsCopy, dominoPartCountsCopy)){  
            region.combinations = new Set([combination]);
            // what is rb??? this is what is in the textbook
            const rb = AC3withBackTracking(regionsCopy, indicesToRegionCopy, dominoPartCountsCopy, newSelectedRegions);
            // if it is successful
            if(rb !== false)
                return rb;
        }

        resetIndicesAndRegions(indicesToRegion, regions);
        resetPartCounts(dominoPartCounts);
    }

    // should you unselect the region here???
    //selectedRegions.delete(region);
    return false;
}


// selects a region using the Minimum Remaining Value heuristic (it's in the textbook)...
// Could you implement a degree heuristic in the case of a tie?
// let selectedRegions = new Set();
// export const resetGetCombinations = () => {
//     selectedRegions = new Set();
// }
const selectRegion = (regions, selectedRegions) => {
    const MRVregion = regions.reduce((leastCombosSoFar, current) =>
        !selectedRegions.has(current) && 
        current?.combinations?.size > 1 && 
        current?.combinations?.size < (leastCombosSoFar?.combinations?.size ?? Infinity)
            ? current
            : leastCombosSoFar,
        null
    );
    // const MRVregion = null;
    // for(const region of regions){
    //     if(!selectedRegions.has(region) && region?.combinations?.length > 1 && region?.combinatino)
    // }
    if(!MRVregion)
        return COMPLETE;

    return MRVregion;
}