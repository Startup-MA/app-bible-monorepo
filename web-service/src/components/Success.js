import Toast from "./Toast.js"

function Success({message, cancelMessage}) {
    return <Toast type="success" message={message} onHide={() => cancelMessage(false)}/>
}

export default Success
