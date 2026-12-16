export const CALL_NO_ANSWER_MS = 85000;
export const callEndLabels=Object.freeze({ended:'Call ended',cancelled:'Call cancelled',missed:'No answer',declined:'Call declined',busy:'Already on another call'});
export function callStatusLabel(call){
 if(!call)return 'Calling…';
 if(call.status==='ended')return callEndLabels[call.endReason]||'Call ended';
 if(call.status==='answered')return 'Connected';
 return call.deliveredAt?'Ringing…':'Calling…';
}
