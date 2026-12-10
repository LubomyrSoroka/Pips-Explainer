
function compareEquals(poppedValue, minHeap){
    poppedValues = [];
    do{
        const nextSmallest = minHeap.pop();
        poppedValues.push(nextSmallest)
        if(poppedValue.priority < nextSmallest.priority)
            break;
        // if the are equal then calculate the max number of implied dominoes from any placement from the root
        // node of this placement and pick the one with the max.
        // alternatively, you could calculate the actual number of implied placements instead of using the max (but outside of this function.)
        
    }while(true)

    // now push all the popped values back
    for(const poppedValue of poppedValues){
        poppedValues.push()
    }
}