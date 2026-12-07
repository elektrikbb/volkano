const contextMenu = document.getElementById("context-menu")
const stylingBar = document.getElementById("styling-bar")
const typing = document.getElementById("typing")
let cursor = /**@type {HTMLElement}*/  (null)
let cursorPos = 0
let count = 0
let charList = []
let pass_FLAG
let IsPassing = false
let selectionList = []
let ogPos

document.addEventListener("contextmenu", (e) => {
    e.preventDefault()
    spawnContextMenu(e.clientX, e.clientY)
})

document.addEventListener("click", (e) => {
    const eTarget = /** @type {HTMLElement} */ (e.target)
    if(!contextMenu.contains(eTarget)) {
        contextMenu.style.visibility = "hidden"
    } else if (contextMenu.contains(eTarget)) {
        switch(eTarget.innerText) {

        }
        contextMenu.style.visibility = "hidden"
    }

    if(stylingBar.contains(eTarget) && eTarget.classList.contains("bar-item") && rangeSelectionTracker()) {
        const selected = []
        for(let i = 0; i < selectionList.length; i += 2) {
            const start = selectionList[i]
            if(start >= 0) {
                selected.push(...charList.slice(start, start + selectionList[i+1]).map(id => document.getElementById(id)))
            }
        }

        if(!selected.length)
            return

        switch(eTarget.innerText) {
            case "Size +":
            case "Size -": {
                const step = eTarget.innerText == "Size +" ? 2 : -2
                for(const letter of selected)
                    letter.style.fontSize = Math.max(2, parseFloat(getComputedStyle(letter).fontSize) + step) + "px"
                break
            }
            case "Bold":
                changestyle("fontWeight", selected.every(letter => letter.style.fontWeight == "bold") ? "" : "bold")
                break
            case "Italic":
                changestyle("fontStyle", selected.every(letter => letter.style.fontStyle == "italic") ? "" : "italic")
                break
            case "Underline":
                changestyle("textDecoration", selected.every(letter => letter.style.textDecoration == "underline") ? "" : "underline")
                break
            case "Blur +":
            case "Blur -": {
                const step = eTarget.innerText == "Blur +" ? 1 : -1
                for(const letter of selected) {
                    const blur = Math.max(0, (parseFloat(letter.style.filter.slice(5)) || 0) + step)
                    letter.style.filter = blur ? `blur(${blur}px)` : ""
                }
                break
            }
        }
        instantBlink()
    }
})

stylingBar.addEventListener("mousedown", (e) => {
    if(e.target.classList.contains("bar-item"))
        e.preventDefault()
})

function spawnContextMenu(x, y) {
    const rect = contextMenu.getBoundingClientRect()
    const menuWidth = rect.width
    const menuHeight = rect.height

    switch (true) {
        case (((y + menuHeight) > window.innerHeight) && ((x + menuWidth) > window.innerWidth)):
            contextMenu.style.top = (y - menuHeight) + "px"
            contextMenu.style.left = (x - menuWidth) + "px"
            console.log("asd")
            break
        case ((x + menuWidth) > window.innerWidth):
            contextMenu.style.top = y + "px"
            contextMenu.style.left = (x - menuWidth) + "px"
            break
        case ((y + menuHeight) > window.innerHeight):
            contextMenu.style.top = (y - menuHeight) + "px"
            contextMenu.style.left = x + "px"
            break
        default:
            contextMenu.style.top = y + "px"
            contextMenu.style.left = x + "px"
    }

    contextMenu.style.visibility = "visible"
}

function delay(ms) {
    return new Promise(function(resolve) {
        setTimeout(resolve, ms)
    })
}

async function cursorBlink() {
    while(true) {
        await delay(100)
        spawnCursor()

        await delay(250)        
        removeCursor()
    }
}

function instantBlink() {
    removeCursor()
    spawnCursor()
}

function spawnCursor() {
    const typingRect = typing.getBoundingClientRect()
    let posChild = document.getElementById(charList[cursorPos])
    let rect 
    cursor = document.getElementById("blinking-cursor")

    if(!cursor) {
        cursor = document.createElement("p")
        cursor.textContent = "|"
        cursor.setAttribute("id", "blinking-cursor")
        if(posChild) {
            rect = posChild.getBoundingClientRect()
            cursor.style.fontSize = getComputedStyle(posChild).fontSize
            cursor.style.left = `${rect.left - typingRect.left}px`
            cursor.style.top = `${rect.top - typingRect.top}px`
        }
        else {
            posChild = document.getElementById(charList[cursorPos-1])
            if(posChild) {
                if(posChild.textContent !== "\n") {
                    rect = posChild.getBoundingClientRect()
                    cursor.style.fontSize = getComputedStyle(posChild).fontSize
                    cursor.style.top = `${rect.top - typingRect.top}px`
                } else
                    cursor.style.fontSize = "30px"
            } else
                cursor.style.fontSize = "30px"
        }
        
        if(cursorPos == charList.length)
            typing.appendChild(cursor)
        else
            typing.insertBefore(cursor, posChild)
    }
}

function removeCursor() {
    cursor = document.getElementById("blinking-cursor")
    if(cursor)
        cursor.remove()
}

cursorBlink()

document.addEventListener("keydown", (e) => {
    e.preventDefault()
    
    if(hotkeyEvent(e)) {}
    else
        singlekeyEvent(e)
    
})


/** @param {KeyboardEvent} e*/
function singlekeyEvent(e) {
    if(e.key.toString().length == 1)
            write(e.key)
    else {
        switch(e.keyCode) {
            case 8:
                backspace()
                break
            case 13:
                write("\n")
                break
            case 9:
                write("\t")
                break
        }

        switch(e.keyCode) {
            case 39:
                moveRight()
                ogPos = cursorPos
                break
            case 37:
                moveLeft()
                ogPos = cursorPos
                break
            case 40:
                moveDown()
                break
            case 38:
                moveUp()
                break
        }
    }
}

function moveDown() {
    const ogX = document.getElementById(charList[ogPos]).getBoundingClientRect().left
    moveRight()
    while(cursorPos < charList.length) {
        if(document.getElementById(charList[cursorPos]).getBoundingClientRect().left > ogX)
            moveRight()
        else
            break
    }
    while(cursorPos < charList.length) {
        if(document.getElementById(charList[cursorPos]).getBoundingClientRect().left >= ogX 
        || document.getElementById(charList[cursorPos]).innerText == "\n")
            break
        else
            moveRight()
    }
}

function moveUp() {
    const ogX = document.getElementById(charList[ogPos]).getBoundingClientRect().left
    moveLeft()
    while(cursorPos > 0) {
        if(document.getElementById(charList[cursorPos]).getBoundingClientRect().left < ogX 
        && document.getElementById(charList[cursorPos]).innerText !== "\n")
            moveLeft()
        else
            break
    }
    while(cursorPos > 0) {
        if(document.getElementById(charList[cursorPos]).getBoundingClientRect().left <= ogX)
            break
        else
            moveLeft()
    }
}

function moveRight() {
    if(cursorPos != charList.length)
        cursorPos++
    instantBlink()
}

function moveLeft() {
    if(cursorPos != 0)
        cursorPos--
    instantBlink()
}

/** @param {KeyboardEvent} e*/
function hotkeyEvent(e) {
    if(e.shiftKey && e.keyCode == 8) {
        if(rangeSelectionTracker()) {deleteSelection()}
        return true
    }

    if(e.ctrlKey && e.keyCode == 8) {
        passBackspace()
        return true
    }
    if(e.ctrlKey && e.keyCode == 39) {
        passMove("right")
        return true
    }
    if(e.ctrlKey && e.keyCode == 37) {
        passMove("left")
        return true
    }
    if(e.ctrlKey && e.key == "c") {
        copyToClip()
        return true
    }
    if(e.ctrlKey && e.key == "v") {
        pasteFromClip()
        return true
    }
}

async function pasteFromClip() {
    const text = (await navigator.clipboard.readText()).split("")
    for(const letter of text) {
       write(letter)
    }
}

function copyToClip() {
    const text = document.getSelection().toString()
    navigator.clipboard.writeText(text)
}

function write(letter) {
    let p = document.createElement("mark")
    p.textContent = letter
    p.setAttribute("id", count)
    charList.splice(cursorPos, 0, count++)
    cursorPos++

    if(cursorPos == charList.length)
        typing.appendChild(p)
    else {
        posChild = document.getElementById(charList[cursorPos])
        typing.insertBefore(p, posChild)
    }

    instantBlink()
}

function backspace() {
    if(cursorPos != 0) {
        document.getElementById(charList[cursorPos-1]).remove()
        charList.splice(cursorPos-1, 1)
        cursorPos--
        instantBlink()
    }
}

function passBackspace() {
    while(pass("left"))
        backspace()
}

function deleteSelection() {
    for(i = 0; i < selectionList.length; i+=2) {
        if(selectionList[i+1] == 0)
            continue
        for(j = 0; j < selectionList[i+1]; j++) {
            document.getElementById(charList[selectionList[i]+j]).remove()
            charList[selectionList[i]+j] = "x"
        }
    }

    if(charList[cursorPos-1] == "x") {
        const newId = charList.slice(0,cursorPos-1).findLast((id) => id !== "x")
        charList = charList.filter(item => item !== "x")
        if(newId !== undefined)
            cursorPos = charList.findIndex(id => id === newId) + 1
        else
            cursorPos = 0
    } else {
        const ogId = charList[cursorPos-1]
        charList = charList.filter(item => item !== "x")
        cursorPos = charList.findIndex(id => id === ogId) + 1
    }

    document.getSelection().empty()
}

function changestyle(style, value) {
    for(i = 0; i < selectionList.length; i+=2) {
        if(selectionList[i+1] == 0)
            continue
        for(j = 0; j < selectionList[i+1]; j++) {
            document.getElementById(charList[selectionList[i]+j]).style[style] = value
        }
    }
}

function pass(direction) {/*add shift for it the other is space to else or else to space*/
    if((cursorPos != 0 && direction == "left") || 
    (cursorPos != charList.length && direction == "right")) {
        let posChild
        if(direction == "left")
            posChild = document.getElementById(charList[cursorPos-1])
        else
            posChild = document.getElementById(charList[cursorPos])

        if(!IsPassing) {
            pass_FLAG = charType(posChild.textContent)
            IsPassing = true
            return true
        } else {
            if(charType(posChild.textContent) == pass_FLAG)
                return true
            else {
                IsPassing = false
                return false
            }
        }
    }
    else
        IsPassing = false
        return false
}

function passMove(direction) {
    while(pass(direction)) {
        if(direction == "right")
            moveRight()
        else
            moveLeft()
    }
}

function charType(char) {
    switch(true) {
        case /^[a-zA-Z]$/.test(char):
            return 0
        case /^[0-9]$/.test(char):
            return 1
        case /[\s\t]$/.test(char):
            return 3
        default:
            return 4
    }
}


document.addEventListener("selectionchange", () => {
    const s = document.getSelection()
    if(s.type == "None") {return}
    const node = s.focusNode.parentElement

    onmouseup = (e) => {
        if(s.type == "Caret" && node) {
            if(node.id)
                cursorPos = charList.indexOf(parseInt(node.id))
            ogPos = cursorPos
            instantBlink()
        }
    }
})

function rangeSelectionTracker() {
    const s = document.getSelection()
    if(s.type == "Range") {
        selectionList.splice(0,selectionList.length)
        for(let i = 0; i < s.rangeCount; i++) {
            const range = s.getRangeAt(i)
            start = charList.indexOf(parseInt(range.startContainer.parentElement.id))+range.startOffset
            end = range.toString().length 
            selectionList.push(start, end)
        }
        return true
    }
    return false
}