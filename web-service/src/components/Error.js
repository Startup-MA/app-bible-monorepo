import Toast from "./Toast.js"

function Error({message, cancelMessage}) {
    return <Toast type="error" message={message} onHide={() => cancelMessage(false)}/>
}

export default Error
