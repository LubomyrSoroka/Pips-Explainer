export class MinHeap {
    constructor() {
        this.heap = [];
    }

    getParentIndex(i) {
        return Math.floor((i - 1) / 2);
    }

    getLeftChildIndex(i) {
        return 2 * i + 1;
    }

    getRightChildIndex(i) {
        return 2 * i + 2;
    }

    swap(i, j) {
        [this.heap[i], this.heap[j]] =
            [this.heap[j], this.heap[i]];
    }

    isEmpty() {
        return this.heap.length === 0;
    }

    size() {
        return this.heap.length;
    }

    peek() {
        return this.heap[0] ?? null;
    }

    push(value, priority) {
        this.heap.push({ value, priority });
        this.bubbleUp(this.heap.length - 1);
    }

    pop() {
        if (this.isEmpty()) return null;

        const min = this.heap[0];
        const last = this.heap.pop();

        if (!this.isEmpty()) {
            this.heap[0] = last;
            this.bubbleDown(0);
        }

        return min;
    }

    bubbleUp(index) {
        while (index > 0) {
            const parent = this.getParentIndex(index);

            if (this.heap[parent].priority <=
                this.heap[index].priority) {
                break;
            }

            this.swap(parent, index);
            index = parent;
        }
    }

    bubbleDown(index) {
        while (true) {
            const left = this.getLeftChildIndex(index);
            const right = this.getRightChildIndex(index);

            let smallest = index;

            if (
                left < this.heap.length &&
                this.heap[left].priority <
                    this.heap[smallest].priority
            ) {
                smallest = left;
            }

            if (
                right < this.heap.length &&
                this.heap[right].priority <
                    this.heap[smallest].priority
            ) {
                smallest = right;
            }

            if (smallest === index) break;

            this.swap(index, smallest);
            index = smallest;
        }
    }
}